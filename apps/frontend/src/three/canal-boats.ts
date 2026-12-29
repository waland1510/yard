import * as THREE from 'three';
import { peg } from './court-kit';
import { pottedPlant } from './front-doors';
import { beam, CONE, made, RING, TRIANGLE } from './front-shapes';
import type { UvRect } from './mesh-batch';
import { WATER } from './mile-end-canal';
import { raiseSet } from './raise-set';
import { makeRng } from './rng';
import { turned } from './street-furniture';
import { lit, type Point, type Shade, StreetKit, shade, tinted } from './street-kit';

const LINES = [
  [-6.2, 0.05, 0.74],
  [-6.08, 0.5, 0.72],
  [-5.8, 0.82, 0.69],
  [-5.3, 1.01, 0.66],
  [-4.6, 1.05, 0.63],
  [2.8, 1.05, 0.63],
  [3.9, 0.98, 0.68],
  [4.8, 0.78, 0.78],
  [5.5, 0.47, 0.91],
  [6, 0.17, 1.03],
  [6.2, 0.03, 1.1],
] as const;
const DECK = 0.5;
const [AFT, FORE] = [-4.3, 2.9];
const [FOOT, EAVES, LEAN] = [0.62, 1.12, 0.13];
const BLACK = 0x17181b;
const BRASS = 0xa9803c;
const CREAM = 0xdccfa6;

interface Livery {
  body: number;
  panel: number;
  line: number;
  roof: number;
}

const LIVERIES: Record<'left' | 'right', Livery> = {
  left: { body: 0x1d4436, panel: 0x7c2a22, line: CREAM, roof: 0x5e6a5f },
  right: { body: 0x5f1c22, panel: 0x1d3350, line: CREAM, roof: 0x6b5a4e },
};

let shell: THREE.BufferGeometry | undefined;
function hull(): THREE.BufferGeometry {
  if (shell) return shell;
  const position: number[] = [];
  const index: number[] = [];
  for (const [s, side] of [-1, 1].entries()) {
    for (const [z, half, top] of LINES) {
      for (const [share, y] of [
        [0.86, -0.25],
        [1, 0.3],
        [1, top],
      ])
        position.push(side * half * share, y, z);
    }
    for (let i = 1; i < LINES.length; i++) {
      for (let k = 0; k < 2; k++) {
        const a = (s * LINES.length + i - 1) * 3 + k;
        const [b, c, d] = [a + 3, a + 4, a + 1];
        index.push(...(s ? [a, d, c, a, c, b] : [a, b, c, a, c, d]));
      }
    }
  }
  const [inside, twin] = [[...index], position.length / 3];
  position.push(...position);
  for (let i = 0; i < inside.length; i += 3) index.push(inside[i] + twin, inside[i + 2] + twin, inside[i + 1] + twin);
  shell = new THREE.BufferGeometry();
  shell.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  shell.setIndex(index);
  shell.computeVertexNormals();
  return shell;
}

/** In `draw`, x runs right as seen from outside, y up the leaning side, z out of it. */
function onFlank(kit: StreetKit, side: number, draw: () => void) {
  const up = new THREE.Vector3(-side * LEAN, EAVES, 0).normalize();
  const along = new THREE.Vector3(0, 0, -side);
  const place = new THREE.Matrix4()
    .makeBasis(along, up, along.clone().cross(up))
    .setPosition(side * 0.98, FOOT, (AFT + FORE) / 2);
  kit.within(place, draw);
}

function field(
  kit: StreetKit,
  [x, y]: readonly [number, number],
  [w, h]: readonly [number, number],
  fill: Shade,
  line: Shade
) {
  kit.sheet('trim', line, [x - w / 2, y, 0.008], [w, 0, 0], [0, h, 0]);
  kit.sheet('trim', fill, [x - w / 2 + 0.03, y + 0.03, 0.012], [w - 0.06, 0, 0], [0, h - 0.06, 0]);
}

function flank(kit: StreetKit, { body, panel, line }: Livery, name: UvRect, rng: () => number) {
  const half = (FORE - AFT) / 2;
  const tall = Math.hypot(LEAN, EAVES);
  kit.sheet('trim', body, [-half, 0, 0], [half * 2, 0, 0], [0, tall, 0]);
  kit.sheet('trim', line, [-half, 0.02, 0.006], [half * 2, 0, 0], [0, 0.035, 0]);
  field(kit, [-half + 1.05, 0.14], [1.7, tall - 0.28], panel, line);
  kit.pane(name, -half + 1.05, 0.36, 0.018, 1.5, 0.4);
  field(kit, [half - 0.62, 0.14], [0.96, tall - 0.28], panel, line);
  for (const [i, x] of [-0.95, 0.15, 1.25, 2.02].entries()) {
    if (i === 3) continue;
    field(kit, [x, 0.14], [0.98, tall - 0.28], panel, line);
    const [w, h, y] = [0.74, 0.46, 0.42];
    kit.room(
      { kind: 'home', room: [1.9, 1.95, 1.9, 0.72], panes: [2, 1], light: rng() < 0.6 ? 1 : 0, drapes: 1 },
      [x, y, 0.02],
      [w, h],
      rng()
    );
    for (const at of [-w / 2 - 0.035, w / 2])
      beam(kit, 'iron', BRASS, [x + at, y - 0.035, x + at + 0.035, y + h + 0.035], 0.01, 0.03);
    for (const at of [y - 0.035, y + h]) beam(kit, 'iron', BRASS, [x - w / 2, at, x + w / 2, at + 0.035], 0.01, 0.03);
  }
}

const FLUE = [
  [0.085, 0],
  [0.085, 0.5],
  [0.12, 0.52],
  [0.12, 0.6],
  [0.07, 0.62],
] as const;
const VENT = [
  [0.035, 0],
  [0.035, 0.06],
  [0.13, 0.07],
  [0.12, 0.12],
  [0.06, 0.155],
  [0.001, 0.16],
] as const;
const CAN = [
  [0.13, 0],
  [0.13, 0.24],
  [0.06, 0.32],
  [0.06, 0.35],
] as const;
const WHOLE: Point = [1, 1, 1];

function roof(kit: StreetKit, { roof: paint }: Livery, side: number) {
  const top = FOOT + EAVES;
  const [half, camber, length] = [0.98 - LEAN + 0.05, 0.09, FORE - AFT + 0.12];
  kit.sheet('trim', paint, [half, top, FORE + 0.06], [0, 0, -length], [-half, camber, 0]);
  kit.sheet('trim', paint, [-half, top, AFT - 0.06], [0, 0, length], [half, camber, 0]);
  for (const s of [-1, 1]) {
    kit.slab('trim', CREAM, [s * half, top - 0.02, (AFT + FORE) / 2], [0.05, 0.07, length]);
    kit.rod('iron', BRASS, [s * 0.76, top + 0.13, AFT + 0.4], [s * 0.76, top + 0.13, FORE - 0.4], 0.016);
    for (let z = AFT + 0.4; z < FORE; z += 1.6)
      kit.rod('iron', BRASS, [s * 0.76, top, z], [s * 0.76, top + 0.13, z], 0.012);
  }
  const ridge = top + camber;
  kit.shape(turned('boat flue', FLUE, 12), 'iron', BLACK, [side * 0.45, top + 0.03, AFT + 1.1], WHOLE);
  for (const y of [0.12, 0.4]) kit.post('iron', BRASS, [side * 0.45, top + 0.03 + y, AFT + 1.1], 0.09, 0.035);
  for (const z of [-1.9, 0.6, 2.3])
    kit.shape(turned('boat vent', VENT, 12), 'iron', BRASS, [0, ridge - 0.01, z], WHOLE);
  kit.slab('solid', 0x8a6f4c, [-side * 0.42, ridge + 0.03, -1], [0.26, 0.045, 2.7]);
  kit.rod('solid', 0xb08a55, [-side * 0.12, ridge + 0.05, -3], [-side * 0.16, ridge + 0.05, 1.6], 0.022);
  kit.rod('solid', 0xa23a2c, [-side * 0.16, ridge + 0.05, 1.6], [-side * 0.165, ridge + 0.05, 2.05], 0.023);
  for (const [i, z] of [-0.6, 0.05, 1.35].entries()) {
    const blooms = i === 1 ? undefined : [0xc4435a, 0xe7a6ac, 0xf0e2d0];
    pottedPlant(kit, [side * 0.42, ridge - 0.02, z], { size: 0.62, green: [0x55733c, 0x6a8747], blooms });
  }
  for (const [z, paintwork] of [
    [AFT + 0.55, 0xa3342a],
    [AFT + 0.85, 0x2d5a3e],
  ])
    kit.shape(turned('water can', CAN, 12), 'trim', paintwork, [side * 0.12, ridge - 0.02, z], WHOLE);
  const [turns, coil] = [3, -side * 0.5];
  for (let i = 0; i < turns; i++)
    kit.shape(
      RING,
      'solid',
      0xbfae8c,
      [coil, ridge + 0.01 + i * 0.03, 1.95],
      [0.17 - i * 0.012, 0.17 - i * 0.012, 0.3],
      [Math.PI / 2, 0, i]
    );
  for (let i = 0; i < 9; i++) {
    const [row, col] = i < 5 ? [0, i] : [1, i - 4.5];
    peg(
      kit,
      'solid',
      tinted(0x7a5a3c, 0.8 + ((i * 5) % 7) * 0.07),
      [side * 0.1, ridge + 0.05 + row * 0.085, -2.9 + col * 0.1],
      [side * 0.62, top + 0.09 + row * 0.085, -2.9 + col * 0.1],
      0.045
    );
  }
}

function stern(kit: StreetKit, { body, line }: Livery) {
  kit.at(0, 0, AFT, Math.PI, () => {
    const top = FOOT + EAVES;
    kit.sheet('trim', body, [-0.98, DECK, 0], [1.96, 0, 0], [0, top - DECK, 0]);
    kit.shape(TRIANGLE, 'trim', body, [0, top - 0.01, 0], [1.72, 0.1, 1]);
    kit.room(
      { kind: 'home', room: [1.9, 1.95, 4, 0.1], panes: [1, 1], light: 1, drapes: 0 },
      [0, DECK + 0.08, 0.012],
      [0.62, 1.08],
      0.12
    );
    for (const side of [-1, 1]) {
      kit.at(side * 0.31, DECK + 0.08, 0.02, -side * 0.28, () => {
        kit.slab('trim', body, [side * 0.165, 0.54, -0.012], [0.33, 1.08, 0.024]);
        kit.sheet('trim', line, [side > 0 ? 0.04 : -0.29, 0.1, 0.006], [0.25, 0, 0], [0, 0.4, 0]);
        kit.sheet('trim', 0x2c5b79, [side > 0 ? 0.04 : -0.29, 0.58, 0.006], [0.25, 0, 0], [0, 0.4, 0], 0xe0b48a);
        for (const [x, y, r, dye] of [
          [0.165, 0.32, 0.055, 0xb23a35],
          [0.1, 0.22, 0.04, 0xd9a441],
          [0.22, 0.2, 0.04, 0xb23a35],
          [0.165, 0.76, 0.05, 0xd7d0c0],
        ])
          kit.ball('trim', dye, [(side > 0 ? 1 : -1) * x, y, 0.01], [r, r, 0.008]);
      });
    }
  });
  const post: Point = [0, 0.7, -6.02];
  kit.rod('iron', BLACK, [0, 0.2, -6.24], post, 0.045);
  const neck: Point[] = [post, [0, 1.08, -6.1], [0, 1.28, -5.95], [0, 1.33, -5.6]];
  for (let i = 1; i < neck.length; i++) kit.rod('trim', i % 2 ? 0xa3342a : CREAM, neck[i - 1], neck[i], 0.034);
  kit.rod('solid', 0x8a5f38, neck[3], [0.02, 1.36, -4.95], 0.026);
}

const COVER = { to: 4.6, foot: 0.74, ridge: 1.58, aft: 0.95, fore: 0.77, panels: 4 } as const;
const [CANVAS, WEBBING] = [0x2b3438, 0x4c5659];

function onCover(side: number, share: number, down: number, lift = 0): Point {
  const { to, foot, ridge, aft, fore } = COVER;
  const half = aft + (fore - aft) * share;
  return [side * (half * down + lift * 0.66), ridge + (foot - ridge) * down + lift * 0.75, FORE + (to - FORE) * share];
}

const patch = (
  side: number,
  [from, to]: readonly [number, number],
  [high, low]: readonly [number, number],
  lift = 0
) => {
  const [a, b, c, d] = [
    onCover(side, to, low, lift),
    onCover(side, from, low, lift),
    onCover(side, from, high, lift),
    onCover(side, to, high, lift),
  ];
  return side > 0 ? ([a, b, c, d] as const) : ([b, a, d, c] as const);
};

function coverOverBow(kit: StreetKit) {
  const { to, ridge, panels } = COVER;
  const sew = (colour: Shade, ...cut: Parameters<typeof patch>) => {
    const cloth = made([patch(...cut)], ([, y, z]) => [z, y]);
    kit.shape(cloth, 'solid', colour, [0, 0, 0], WHOLE);
    cloth.dispose();
  };
  for (const side of [-1, 1]) {
    for (let i = 0; i < panels; i++) {
      sew(tinted(CANVAS, i % 2 ? 0.92 : 1.1), side, [i / panels, (i + 1) / panels], [0, 1]);
      if (i) sew(WEBBING, side, [i / panels - 0.012, i / panels + 0.012], [0.02, 0.93], 0.006);
      for (const along of [0.25, 0.75]) {
        const share = (i + along) / panels;
        const eye = onCover(side, share, 0.955, 0.018);
        const [x, y, z] = onCover(side, share, 1.16);
        kit.shape(RING, 'iron', BRASS, eye, [0.02, 0.02, 0.05], [0, (side * Math.PI) / 2, 0]);
        kit.rod('solid', 0xb9ab8a, eye, [x + side * 0.02, y, z], 0.007);
      }
    }
    sew(WEBBING, side, [0, 1], [0.92, 1], 0.008);
    sew(WEBBING, side, [0.965, 1], [0, 0.92], 0.007);
  }
  kit.slab('trim', 0x6f4d2f, [0, ridge + 0.012, (FORE + to) / 2 + 0.02], [0.2, 0.035, to - FORE + 0.02]);
}

function bow(kit: StreetKit, { body, line }: Livery) {
  const [to, height] = [COVER.to, COVER.ridge - COVER.foot];
  kit.sheet('trim', body, [-0.98, DECK, FORE], [1.96, 0, 0], [0, FOOT + EAVES - DECK, 0]);
  kit.shape(TRIANGLE, 'trim', body, [0, FOOT + EAVES - 0.01, FORE], [1.72, 0.1, 1]);
  coverOverBow(kit);
  kit.shape(TRIANGLE, 'trim', body, [0, COVER.foot, to], [COVER.fore * 2, height, 1]);
  kit.shape(TRIANGLE, 'trim', line, [0, COVER.foot + 0.08, to + 0.006], [1.26, height * 0.8, 1]);
  kit.shape(TRIANGLE, 'trim', body, [0, COVER.foot + 0.11, to + 0.01], [1.13, height * 0.72, 1]);
  const lamp: Point = [0, 1.34, to + 0.19];
  kit.slab('iron', BRASS, [0, lamp[1] - 0.1, to + 0.08], [0.035, 0.2, 0.05]);
  kit.shape(CONE, 'iron', BRASS, lamp, [0.105, 0.17, 0.105], [-Math.PI / 2, 0, 0]);
  kit.shape(RING, 'iron', BRASS, lamp, [0.1, 0.1, 0.35]);
  kit.ball('glow', lit(0xffe2b0, 1.9), [0, lamp[1], lamp[2] - 0.01], [0.092, 0.092, 0.03]);
  kit.post('iron', BLACK, [0, 0.8, 5.35], 0.035, 0.24);
  kit.rod('iron', BLACK, [-0.12, 1, 5.35], [0.12, 1, 5.35], 0.025);
  for (const side of [-1, 1]) {
    fender(kit, 0xcfc2a0, [side * 0.52, 0.8, 5.56], [side * 0.66, 0.34, 5.46], 0.075);
    for (const [z, half] of [
      [-3.4, 1.05],
      [2.2, 1.05],
    ])
      fender(kit, 0x2a2620, [side * (half + 0.05), 0.62, z], [side * (half + 0.05), 0.16, z], 0.06);
  }
}

function fender(kit: StreetKit, rope: Shade, top: Point, foot: Point, thick: number) {
  peg(kit, 'solid', rope, top, foot, thick);
  for (const share of [0.12, 0.5, 0.88]) {
    const at = (axis: 0 | 1 | 2) => top[axis] + (foot[axis] - top[axis]) * share;
    kit.shape(RING, 'solid', 0x8d7c5c, [at(0), at(1), at(2)], [thick, thick, 0.28], [Math.PI / 2, 0, 0]);
  }
  kit.rod('solid', 0x8d7c5c, top, [top[0] * 0.94, top[1] + 0.3, top[2]], 0.014);
}

export function livedInBoat(side: -1 | 1, name: UvRect, signs: THREE.Texture, breeze: { value: number }): THREE.Group {
  const boat = new THREE.Group();
  boat.name = 'narrowboat';
  const livery = LIVERIES[side < 0 ? 'left' : 'right'];
  const kit = new StreetKit(true, makeRng(side < 0 ? 4101 : 4102));
  const rng = kit.extra;
  kit.shape(hull(), 'trim', BLACK, [0, 0, 0], WHOLE);
  for (const s of [-1, 1]) {
    for (let i = 1; i < LINES.length; i++) {
      const [[z0, a, h0], [z1, b, h1]] = [LINES[i - 1], LINES[i]];
      kit.rod('trim', livery.panel, [s * a, h0, z0], [s * b, h1, z1], 0.035);
      kit.rod('iron', BLACK, [s * (a + 0.01), 0.34, z0], [s * (b + 0.01), 0.34, z1], 0.028);
    }
  }
  const rim = LINES.map(([z, half]): Point => [-half * 0.98, DECK, z]);
  kit.ground('solid', 0x4a4038, [...rim, ...[...LINES].reverse().map(([z, half]): Point => [half * 0.98, DECK, z])]);
  for (const s of [-1, 1]) onFlank(kit, s, () => flank(kit, livery, name, rng));
  roof(kit, livery, side);
  stern(kit, livery);
  bow(kit, livery);
  kit.shape(
    RING,
    'trim',
    shade(CREAM),
    [-side * 0.52, FOOT + EAVES + 0.12, -3.5],
    [0.26, 0.26, 0.9],
    [Math.PI / 2 + side * 0.08, 0, 0]
  );
  kit.light({ colour: 0xffc48a, intensity: 0.18, reach: 5, size: 0.5 }, [0, 1.2, side < 0 ? 5 : -5]);
  raiseSet(kit, { recipe: { kind: 'render', seed: 41 }, shine: 0.9, signs, breeze }, boat);
  boat.position.set(side * 3.95, WATER, side < 0 ? -21.9 : -23.2);
  boat.rotation.y = side < 0 ? -0.11 : Math.PI + 0.12;
  return boat;
}

/** In the frame of the canal. */
export function cleats(boat: THREE.Object3D): THREE.Vector3[] {
  boat.updateMatrix();
  return [-5.2, 5.35].map((z) => new THREE.Vector3(0, 0.95, z).applyMatrix4(boat.matrix));
}
