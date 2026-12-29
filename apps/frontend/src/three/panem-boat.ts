import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { boatPrints } from './capitol/room-boat-prints';
import { GUESTS, inHand, toasting } from './capitol/room-guests';
import {
  CATCH,
  HEIRESS,
  MARIGOLD_CREW,
  MARIGOLD_ROOM,
  MENDER,
  POTS,
  TOURIST,
  TUB,
  wheelhouseInterior,
} from './capitol/room-marigold';
import {
  BENCH,
  DOORWAY,
  deckAt,
  GATE,
  HOUSE,
  HULL,
  LANTERN,
  MAST,
  NET,
  PULPIT,
  railAt,
  STOVE,
  WELL,
} from './capitol/room-marigold-plan';
import { CloseUp } from './close-up';
import { furnished } from './interior';
import { neighbour } from './neighbour';
import { mount, prefersStillness, type ShowKit, showPaints, showpiece, vec } from './panem-vehicles';
import { litPrints } from './print-book';
import { BERTH } from './river-pier';
import { type StillLook, type StillPose, seated } from './still-figure';
import type { Point } from './street-kit';
import { dress, hitBox } from './vehicle-assembly';
import { cell, partsMat } from './vehicle-atlas';
import { type CoachKit, coachwork } from './vehicle-coach';
import { block, type Entrance, eveningLamp, makeHandle, paintMat, type VehicleHandle } from './vehicle-kit';
import { every, type ShellFace } from './vehicle-shell';

const OCHRE = 0xa86f26;
const CREAM = 0xf0e6cf;
const GREEN = 0x3f6b4c;
const TIMBER = 0x7a4d2c;
const PINE = 0xa9743f;
const ROPE = 0xc6a871;
const NETTING = 0x3f6f6a;
const CORAL = 0xd9573a;
const IRON = 0x2c3030;
const SILVER = 0xb9c6c8;
const COPPER = 0xd98a52;
const GOLD = 0xd8a243;
const CRIMSON = 0xa81f33;

const SIDES = [1, -1] as const;
const QUARTER = Math.PI / 2;
const DECK = deckAt(-1);

function hull(kit: CoachKit) {
  const { fine } = kit;
  const { width, top, rear, front } = HULL.spec;
  const [x, z0, z1] = [WELL.half + 0.03, HOUSE.back + 0.01, HOUSE.front - 0.01];
  const along = [...every(rear + 0.6, z0 - 0.2, fine ? 0.36 : 1), z0, ...every(z0 + 0.4, z1 - 0.3, 0.4), z1];
  const cuts = {
    x: fine ? [-x, -0.36, 0, 0.36, x] : [-x, x],
    z: [...along, ...every(z1 + 0.4, front - 0.5, fine ? 0.36 : 1.1)],
  };
  kit.add(
    'paint',
    HULL.skin({
      ...cuts,
      y: fine ? [-0.1, 0.15, 0.4, 0.65] : [0.3],
      curve: fine ? 3 : 1,
      hole: (face) => face === 'top',
    })
  );
  const planks = HULL.skin({
    ...cuts,
    y: [],
    curve: 1,
    hole: (face, a, b) => face !== 'top' || (Math.abs(a) < x && b > z0 && b < z1),
    sheet: (_, a, b) => [(a + width / 2) / width, (b - rear) / (front - rear)],
  });
  kit.add('parts', cell(planks, 'planks'), new THREE.Matrix4().makeTranslation(0, -0.05, 0));
  const belt = { sides: fine ? 6 : 4, curve: fine ? 4 : 1 };
  kit.trim('cream', HULL.belt(top - 0.06, 0.055, belt));
  kit.trim('white', HULL.belt(0.12, 0.03, { ...belt, sides: 4 }));
}

function wheelhouse(kit: ShowKit) {
  const { fine } = kit;
  const { half, back, front, sill, head } = HOUSE;
  const middle = (back + front) / 2;
  const boards = (from: Point, along: 'x' | 'z', long: number) => {
    const count = fine ? Math.max(1, Math.round(long / 0.21)) : Math.max(1, Math.round(long / 0.75));
    const wide = long / count;
    for (let i = 0; i < count; i++) {
      const [x, y, z] = from;
      const at: Point = along === 'x' ? [x + (i + 0.5) * wide, y, z] : [x, y, z + (i + 0.5) * wide];
      const size: Point = along === 'x' ? [wide - 0.012, 0.82, 0.07] : [0.07, 0.82, wide - 0.012];
      kit.box('satin', i % 3 === 1 ? 0xe4d8bd : CREAM, size, at, undefined, fine ? 0.012 : 0);
    }
  };
  const y = DECK + 0.41;
  for (const side of SIDES) boards([side * half, y, back], 'z', front - back);
  boards([-half, y, front], 'x', half * 2);
  boards([-half, y, back], 'x', DOORWAY.from + half);
  boards([DOORWAY.to, y, back], 'x', half - DOORWAY.to);

  const post = (x: number, z: number, foot: number, thick: number) =>
    kit.box('satin', GREEN, [thick, head - foot, thick], [x, (head + foot) / 2, z]);
  for (const x of [-half, half]) for (const z of [front, back]) post(x, z, DECK, 0.09);
  for (const x of [DOORWAY.from - 0.025, DOORWAY.to + 0.03]) post(x, back, DECK, 0.06);
  for (const side of SIDES) {
    post(side * half, middle, sill, 0.055);
    for (const up of [sill - 0.02, head - 0.03])
      kit.box('satin', GREEN, [0.1, 0.07, front - back], [side * half, up, middle], undefined, fine ? 0.02 : 0);
  }
  post(-0.1, front, sill, 0.045);
  for (const up of [sill - 0.02, head - 0.03]) kit.box('satin', GREEN, [half * 2, 0.07, 0.1], [0, up, front]);
  kit.box('satin', GREEN, [DOORWAY.from + half, 0.07, 0.1], [(DOORWAY.from - half) / 2, sill - 0.02, back]);
  kit.box('satin', GREEN, [half * 2, 0.07, 0.1], [0, head - 0.03, back]);

  kit.box('satin', CREAM, [1.86, 0.05, 1.98], [0, head + 0.05, middle + 0.02], [-0.03, 0, 0], 0);
  kit.box('satin', CORAL, [1.8, 0.09, 1.92], [0, head + 0.11, middle + 0.02], [-0.03, 0, 0], 0.035);
  const [px, pz] = [STOVE.x - 0.07, STOVE.z - 0.05];
  kit.rod('metal', IRON, [px, head, pz], [px, head + 0.62, pz], 0.062, 0.055);
  kit.put('metal', IRON, new THREE.ConeGeometry(0.12, 0.1, fine ? 12 : 6), [px, head + 0.7, pz]);
}

function shut(kit: ShowKit) {
  const { half, floor, back, front } = WELL;
  const middle = (back + front) / 2;
  kit.box('satin', TIMBER, [half * 2, 0.04, front - back], [0, floor, middle], undefined, 0);
  for (const side of SIDES)
    kit.box('satin', TIMBER, [0.03, 0.45, front - back], [side * half, floor + 0.2, middle], undefined, 0);
  kit.hoop('satin', PINE, 0.22, 0.022, [0.3, 1.62, -0.99], [-0.22, 0, 0]);
}

function net(kit: ShowKit) {
  const [across, down] = kit.fine ? [10, 6] : [4, 2];
  const sag = (u: number, v: number): Point => [
    NET.x - Math.sin(u * Math.PI) * 0.1 - v * 0.08,
    3.1 - v * 1.45 - Math.sin(u * Math.PI) * 0.36 - 0.12 * Math.sin(u * 9) * v,
    NET.from + u * (NET.to - NET.from) - v * 0.1 * Math.cos(u * 3),
  ];
  for (let i = 0; i <= across; i++)
    for (const v of [0, 0.5]) kit.thread(NETTING, sag(i / across, v), sag(i / across, v + 0.5), 0.011);
  const pieces = kit.fine ? 8 : 4;
  for (let j = 0; j <= down; j++)
    for (let k = 0; k < pieces; k++)
      kit.thread(j ? NETTING : ROPE, sag(k / pieces, j / down), sag((k + 1) / pieces, j / down), j ? 0.011 : 0.022);
  if (kit.fine)
    for (let i = 1; i < across; i += 2) {
      const [x, y, z] = sag(i / across, 0);
      kit.thread(ROPE, [x, y, z], [NET.x, 3.14, z], 0.011);
    }
  const floats = kit.fine ? 9 : 4;
  for (let i = 0; i < floats; i++)
    kit.ball('lacquer', i % 2 ? CORAL : CREAM, sag((i + 0.5) / floats, 1), [0.075, 0.065, 0.075]);
}

function bunting(kit: ShowKit, from: Point, to: Point, sag: number, flags: number) {
  const on = (t: number): Point => {
    const [x, y, z] = [0, 1, 2].map((k) => from[k] + (to[k] - from[k]) * t);
    return [x, y - sag * Math.sin(t * Math.PI), z];
  };
  const steps = kit.fine ? 8 : 3;
  for (let i = 0; i < steps; i++) kit.thread(ROPE, on(i / steps), on((i + 1) / steps), 0.008);
  for (let i = 0; i < flags; i++) {
    const [a, b] = [on((i + 0.2) / flags), on((i + 0.8) / flags)];
    const tip: Point = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.16, (a[2] + b[2]) / 2];
    kit.leaf('satin', [CORAL, 0xf6c02c, 0x2f8f86, CREAM][i % 4], a, tip, b);
  }
}

function rigging(kit: ShowKit) {
  const { fine } = kit;
  const { x, z } = MAST;
  const [top, boom] = [3.75, 3.1];
  kit.rod('satin', TIMBER, [x, DECK, z], [x, top, z - 0.06], 0.06, 0.04);
  kit.rod('satin', TIMBER, [x, boom, z], [NET.x, boom, NET.to + 0.14], 0.036);
  kit.rod('satin', ROPE, [x, top - 0.1, z - 0.05], [NET.x, boom + 0.02, NET.to + 0.1], 0.012);
  const staff: Point = [0, 3.5, PULPIT + 0.24];
  kit.rod('satin', TIMBER, [0, deckAt(PULPIT) - 0.1, PULPIT + 0.1], staff, 0.034, 0.02);
  kit.ball('metal', GOLD, [0, 3.53, PULPIT + 0.24], 0.045);
  bunting(kit, [x, top - 0.1, z - 0.05], staff, 0.1, fine ? 12 : 6);
  bunting(kit, [x, top - 0.1, z - 0.05], [0.3, HOUSE.head + 0.12, HOUSE.back + 0.2], 0.2, fine ? 11 : 5);
  if (fine)
    for (const y of [DECK + 0.05, boom - 0.08, boom + 0.08])
      kit.hoop('metal', IRON, 0.062, 0.012, [x, y, z], [QUARTER, 0, 0]);

  const [lx, ly, lz] = LANTERN;
  kit.tube(
    'metal',
    IRON,
    [
      [lx, HOUSE.head, HOUSE.back - 0.03],
      [lx, ly + 0.36, lz + 0.05],
      [lx, ly + 0.2, lz],
    ],
    0.014
  );
  kit.ball('glow', 0xffffff, LANTERN, [0.075, 0.1, 0.075]);
  for (const dy of [-0.12, 0.12])
    kit.put('metal', COPPER, new THREE.CylinderGeometry(0.06, 0.1, 0.05, fine ? 12 : 6), [lx, ly + dy, lz]);
  for (const side of SIDES)
    for (const [i, along] of [-2.0, -0.6, 1.0].entries()) {
      const spot = HULL.at(side === 1 ? 'left' : 'right', along, 0.5, 0.09);
      kit.ball('lacquer', i % 2 ? CREAM : CORAL, [spot.x, spot.y, spot.z], [0.1, 0.19, 0.1]);
      if (fine) kit.rod('satin', ROPE, [spot.x, spot.y + 0.17, spot.z], [spot.x * 0.97, 1.02, spot.z], 0.012);
    }
}

const RAIL = 0.94;

function railing(kit: ShowKit) {
  const { fine } = kit;
  const pace = fine ? 0.6 : 1.5;
  const foot = (x: number, z: number): Point => [x, deckAt(z), z];
  const forward = every(0, 1, pace / (PULPIT - GATE.to)).map((t) => GATE.to + t * (PULPIT - GATE.to));
  const aft = every(0, 1, pace / (PULPIT - GATE.from)).map((t) => PULPIT + t * (GATE.from - PULPIT));
  const stern = railAt(GATE.from);
  const over = every(1, fine ? 3 : 1, 1).map((i) => -stern + (i * stern) / (fine ? 2 : 1));
  const posts = [
    ...forward.map((z) => foot(railAt(z), z)),
    ...aft.map((z) => foot(-railAt(z), z)),
    ...over.map((x) => foot(x, GATE.from)),
    foot(stern, GATE.from),
  ];
  posts.forEach(([x, y, z], i) => {
    kit.rod('satin', TIMBER, [x, y, z], [x, y + RAIL, z], 0.028, 0.024);
    if (i === 0) return;
    const [bx, by, bz] = posts[i - 1];
    kit.rod('satin', PINE, [bx, by + RAIL, bz], [x, y + RAIL, z], 0.034);
    for (const share of fine ? [0.34, 0.66] : [0.5])
      kit.thread(ROPE, [bx, by + RAIL * share, bz], [x, y + RAIL * share, z], 0.011);
  });
}

function gull(kit: ShowKit) {
  const at: Point = [0.3, HOUSE.head + 0.29, -1.45];
  kit.ball('satin', 0xf6f2e8, at, [0.08, 0.085, 0.16]);
  kit.ball('satin', 0xf6f2e8, [at[0], at[1] + 0.12, at[2] + 0.12], 0.056);
  kit.put(
    'satin',
    0xe39a2a,
    new THREE.ConeGeometry(0.018, 0.075, 5),
    [at[0], at[1] + 0.115, at[2] + 0.195],
    [QUARTER, 0, 0]
  );
  for (const side of SIDES) {
    kit.ball('satin', 0x9aa3a8, [at[0] + side * 0.065, at[1] + 0.02, at[2] - 0.03], [0.026, 0.055, 0.16]);
    kit.rod('satin', 0xe39a2a, [at[0] + side * 0.03, at[1] - 0.14, at[2]], [at[0] + side * 0.03, at[1], at[2]], 0.009);
    kit.ball('satin', 0x16161a, [at[0] + side * 0.043, at[1] + 0.135, at[2] + 0.15], 0.009);
  }
}

function gate(kit: ShowKit) {
  const long = GATE.to - GATE.from - 0.05;
  for (const z of [0.03, long]) kit.rod('satin', TIMBER, [0, 0.06, z], [0, RAIL, z], 0.022);
  for (const y of [0.1, RAIL]) kit.rod('satin', PINE, [0, y, 0.02], [0, y, long + 0.01], y > 0.5 ? 0.032 : 0.02);
  kit.rod('satin', PINE, [0, 0.12, 0.05], [0, RAIL - 0.03, long - 0.02], 0.016);
  if (kit.fine) kit.box('metal', GOLD, [0.03, 0.05, 0.09], [0, RAIL - 0.05, long - 0.02]);
}

const local = (at: Point, turn: number) => {
  const place = new THREE.Matrix4().makeRotationY(turn).setPosition(...at);
  return (x: number, y: number, z: number): Point => {
    const spot = new THREE.Vector3(x, y, z).applyMatrix4(place);
    return [spot.x, spot.y, spot.z];
  };
};

function somebody(kit: ShowKit, look: StillLook, pose: StillPose, at: Point, turn: number) {
  const place = new THREE.Matrix4().makeRotationY(turn).setPosition(...at);
  for (const part of neighbour(look, pose, kit.fine ? 'near' : 'far'))
    kit.put('satin', 0xffffff, part.applyMatrix4(place));
}

function fish(kit: ShowKit, at: Point, turn: number, lean: number) {
  const place = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(lean, turn, 0));
  const tail = new THREE.Vector3(0, 0, -0.2).applyMatrix4(place).add(vec(at));
  kit.put('metal', SILVER, new THREE.SphereGeometry(1, 8, 5), at, [lean, turn, 0], [0.035, 0.055, 0.17]);
  kit.put(
    'metal',
    0x8fa5aa,
    new THREE.ConeGeometry(0.055, 0.1, 4),
    [tail.x, tail.y, tail.z],
    [lean + QUARTER, turn, 0],
    [0.4, 1, 1]
  );
}

function basket(kit: ShowKit, [x, y, z]: Point) {
  kit.put('satin', 0xb98a4e, new THREE.CylinderGeometry(0.31, 0.24, 0.34, 18, 1, true), [x, y + 0.17, z]);
  kit.put('satin', 0xdfeef2, new THREE.CircleGeometry(0.3, 14).rotateX(-QUARTER), [x, y + 0.29, z]);
  for (const up of [0.06, 0.16, 0.26])
    kit.hoop('satin', 0x94683a, 0.248 + up * 0.2, 0.016, [x, y + up, z], [QUARTER, 0, 0]);
  kit.hoop('satin', 0x94683a, 0.31, 0.026, [x, y + 0.34, z], [QUARTER, 0, 0]);
  for (let i = 0; i < 9; i++) {
    const [turn, out] = [i * 2.4, 0.05 + (i % 3) * 0.06];
    const at: Point = [x + Math.cos(turn) * out, y + 0.35 + (i % 2) * 0.05, z + Math.sin(turn) * out];
    fish(kit, at, turn, -0.5 + (i % 4) * 0.3);
  }
}

function coil(kit: ShowKit, [x, y, z]: Point, radius: number, turns: number) {
  for (let i = 0; i < turns; i++)
    kit.hoop('satin', i % 2 ? 0xb39560 : ROPE, radius - i * 0.018, 0.03, [x, y + 0.03 + i * 0.05, z], [QUARTER, 0, 0]);
}

function pot(kit: ShowKit, at: Point, turn: number) {
  const to = local(at, turn);
  const [half, high] = [0.2, 0.3];
  for (const z of [-0.3, 0, 0.3]) {
    const bow = [-1, -0.92, -0.55, 0, 0.55, 0.92, 1].map((t) => to(t * half, 0.03 + high * (1 - Math.abs(t) ** 3), z));
    kit.tube('satin', PINE, bow, 0.015);
  }
  for (const x of [-half, half]) kit.rod('satin', TIMBER, to(x, 0.02, -0.33), to(x, 0.02, 0.33), 0.02);
  for (const z of [-0.2, 0, 0.2]) kit.box('satin', TIMBER, [half * 2, 0.02, 0.06], to(0, 0.02, z), [0, turn, 0], 0);
  for (let i = 0; i < 7; i++) {
    const t = -0.95 + (i * 1.9) / 6;
    const [x, y] = [t * half, 0.03 + high * (1 - Math.abs(t) ** 3)];
    kit.thread(NETTING, to(x, y, -0.3), to(x, y, 0.3), 0.008);
  }
  for (const end of [-0.3, 0.3])
    for (let i = 0; i < 4; i++) {
      const t = -0.7 + i * 0.46;
      kit.thread(NETTING, to(t * half, 0.03, end), to(-t * half * 0.7, 0.03 + high * 0.9, end), 0.007);
    }
}

function lobster(kit: ShowKit, at: Point, turn: number) {
  const to = local(at, turn);
  const shell = 0xb3322a;
  for (const [i, r] of [0.045, 0.04, 0.034, 0.028].entries())
    kit.put('lacquer', shell, new THREE.SphereGeometry(r, 7, 5), to(0, 0.035, 0.06 - i * 0.055));
  for (const side of SIDES) {
    kit.rod('lacquer', shell, to(side * 0.03, 0.03, 0.08), to(side * 0.09, 0.03, 0.15), 0.011);
    kit.put(
      'lacquer',
      shell,
      new THREE.SphereGeometry(0.03, 7, 5),
      to(side * 0.095, 0.035, 0.185),
      [0, turn, 0],
      [0.7, 0.6, 1.4]
    );
    kit.box('satin', 0x2f6fe0, [0.05, 0.02, 0.02], to(side * 0.095, 0.04, 0.18), [0, turn, 0], 0);
  }
}

function barrel(kit: ShowKit, [x, y, z]: Point, radius: number, high: number, colour = PINE) {
  const staves = [0, 0.25, 0.5, 0.75, 1].map(
    (t) => new THREE.Vector2(radius * (0.86 + 0.14 * Math.sin(t * Math.PI)), t * high)
  );
  kit.put('satin', colour, new THREE.LatheGeometry(staves, 14), [x, y, z]);
  kit.put('satin', TIMBER, new THREE.CircleGeometry(radius * 0.86, 14).rotateX(-QUARTER), [x, y + high - 0.02, z]);
  for (const t of [0.14, 0.86])
    kit.put('metal', IRON, new THREE.CylinderGeometry(radius * 0.95, radius * 0.95, 0.035, 14, 1, true), [
      x,
      y + t * high,
      z,
    ]);
}

function pompon(size: number) {
  const made = new THREE.IcosahedronGeometry(size, 0);
  const { position, normal } = made.attributes;
  const out = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    out.fromBufferAttribute(position, i).normalize();
    normal.setXYZ(i, out.x, out.y, out.z);
  }
  return made;
}

function marigolds(kit: ShowKit, [x, y, z]: Point, wide: number, deep: number, heads: number) {
  kit.put('satin', GREEN, new THREE.IcosahedronGeometry(0.5, 1), [x, y, z], undefined, [wide, 0.2, deep]);
  for (let i = 0; i < heads; i++) {
    const spin = i * 2.4;
    const out = 0.46 * Math.sqrt((i + 0.5) / heads);
    const at: Point = [
      x + Math.cos(spin) * out * wide,
      y + 0.1 * Math.cos(out * 2.6) + 0.02,
      z + Math.sin(spin) * out * deep,
    ];
    kit.put('satin', [0xf08a1c, 0xf6b02c, 0xe06a1a][i % 3], pompon(0.036 + (i % 3) * 0.005), at, [i, i, 0]);
  }
}

function crate(kit: ShowKit, at: Point, turn: number, size: Point, colour: number) {
  const to = local(at, turn);
  const [w, h, d] = size;
  for (const side of SIDES) {
    for (const y of [0.25, 0.75]) {
      kit.box('satin', colour, [w, h * 0.42, 0.02], to(0, h * y, side * (d / 2)), [0, turn, 0], 0);
      kit.box('satin', colour, [0.02, h * 0.42, d], to(side * (w / 2), h * y, 0), [0, turn, 0], 0);
    }
    for (const end of SIDES)
      kit.box('satin', TIMBER, [0.035, h, 0.035], to((side * w) / 2.1, h / 2, (end * d) / 2.1), [0, turn, 0], 0);
  }
  kit.box('satin', 0xdfeef2, [w - 0.04, 0.02, d - 0.04], to(0, h * 0.78, 0), [0, turn, 0], 0);
}

function firstClass(kit: ShowKit) {
  const { from, to, back, seat } = BENCH;
  const [long, middle, y] = [to - from, (from + to) / 2, deckAt(-0.5)];
  kit.box('satin', TIMBER, [long, seat - 0.12, 0.42], [middle, y + (seat - 0.12) / 2, back + 0.23]);
  for (const share of [0.25, 0.75])
    kit.box(
      'satin',
      CRIMSON,
      [long / 2 - 0.012, 0.13, 0.46],
      [from + share * long, y + seat - 0.06, back + 0.26],
      undefined,
      0.04
    );
  const channels = 8;
  for (let i = 0; i < channels; i++) {
    const x = from + ((i + 0.5) * long) / channels;
    kit.put(
      'satin',
      CRIMSON,
      new THREE.CylinderGeometry(long / channels / 1.9, long / channels / 1.9, 0.46, 7).rotateY(0.4),
      [x, y + seat + 0.24, back + 0.05],
      [-0.08, 0, 0],
      [1, 1, 0.6]
    );
  }
  kit.rod('metal', GOLD, [from, y + seat + 0.49, back + 0.03], [to, y + seat + 0.49, back + 0.03], 0.022);
  kit.box('metal', GOLD, [long + 0.02, 0.03, 0.02], [middle, y + seat - 0.14, back + 0.46], undefined, 0);
  for (const x of [from - 0.02, to + 0.02]) {
    kit.rod('metal', GOLD, [x, y, back + 0.03], [x, y + seat + 0.52, back + 0.03], 0.018);
    kit.ball('metal', GOLD, [x, y + seat + 0.55, back + 0.03], 0.038);
    kit.rod('metal', GOLD, [x, y, back + 0.44], [x, y + seat + 0.2, back + 0.44], 0.014);
    kit.rod('satin', CRIMSON, [x, y + seat + 0.21, back + 0.06], [x, y + seat + 0.21, back + 0.46], 0.034);
  }
}

function bow(kit: ShowKit) {
  const z = 2.92;
  const y = deckAt(z);
  for (const side of SIDES) kit.rod('satin', TIMBER, [side * 0.2, y, z], [side * 0.2, y + 0.98, z], 0.034, 0.028);
  kit.rod('satin', TIMBER, [-0.28, y + 0.96, z], [0.28, y + 0.96, z], 0.034);
  const bell = [
    [0.004, 0.24],
    [0.05, 0.235],
    [0.066, 0.2],
    [0.075, 0.1],
    [0.095, 0.04],
    [0.125, 0],
    [0.112, 0.004],
  ].map(([r, up]) => new THREE.Vector2(r, up));
  kit.put('metal', GOLD, new THREE.LatheGeometry(bell, 18), [0, y + 0.66, z]);
  kit.rod('metal', IRON, [0, y + 0.88, z], [0, y + 0.95, z], 0.014);
  kit.rod('satin', ROPE, [0, y + 0.72, z], [0, y + 0.46, z], 0.011);
  kit.ball('satin', ROPE, [0, y + 0.44, z], 0.026);
  kit.rod('satin', TIMBER, [0, deckAt(3.2), 3.22], [0, deckAt(3.2) + 0.42, 3.22], 0.07);
  coil(kit, [0.4, deckAt(2.75), 2.72], 0.21, 4);
}

function lifebuoy(kit: ShowKit, side: 1 | -1) {
  const at: Point = [side * (HOUSE.half + 0.085), 1.36, -1.6];
  kit.hoop('lacquer', CORAL, 0.21, 0.05, at, [0, QUARTER, 0]);
  for (let i = 0; i < 4; i++) {
    const turn = (i * Math.PI) / 2 + 0.6;
    const band = new THREE.TorusGeometry(0.21, 0.0535, 7, 4, 0.34).rotateZ(turn).rotateY(QUARTER);
    kit.put('lacquer', CREAM, band, at);
  }
}

function deckhands(kit: ShowKit) {
  const stern = deckAt(-3.2);
  for (const [i, turn] of [0.12, -0.1, 0.2].entries()) pot(kit, [POTS.x, stern + i * 0.34, POTS.z], turn);
  lobster(kit, [POTS.x, stern + 0.4, POTS.z + 0.08], 0.4);
  lobster(kit, [POTS.x + 0.02, stern + 0.05, POTS.z], 2.6);
  coil(kit, [0.08, stern, -3.38], 0.16, 3);
  barrel(kit, TUB, 0.17, 0.3);
  marigolds(kit, [TUB[0], TUB[1] + 0.33, TUB[2]], 0.42, 0.42, 22);

  const [boxed, sill] = [(DOORWAY.from - HOUSE.half) / 2 - 0.02, HOUSE.sill];
  kit.box('satin', TIMBER, [0.66, 0.12, 0.13], [boxed, sill + 0.07, HOUSE.back]);
  marigolds(kit, [boxed, sill + 0.15, HOUSE.back], 0.68, 0.19, 26);
  for (const side of SIDES) lifebuoy(kit, side);

  firstClass(kit);
  const sipping = toasting(BENCH.seat, { glance: 0.35, nod: -0.04 });
  somebody(kit, GUESTS.heiress, sipping, HEIRESS, 0);
  const [gx, gy, gz] = inHand(sipping, HEIRESS);
  kit.rod('lacquer', 0xe8f0ee, [gx, gy, gz], [gx, gy + 0.09, gz], 0.004);
  kit.put('lacquer', 0xe8f0ee, new THREE.CylinderGeometry(0.044, 0.012, 0.05, 9, 1, true), [gx, gy + 0.11, gz]);
  kit.put('satin', 0xff4f9a, new THREE.CircleGeometry(0.04, 10).rotateX(-QUARTER), [gx, gy + 0.13, gz]);

  const [tx, ty, tz] = TOURIST;
  const queasy: StillPose = {
    hips: 0.86,
    lean: 0.62,
    nod: 0.42,
    feet: [
      [0.12, 0.08, -0.06],
      [-0.12, 0.08, -0.1],
    ],
    hands: [
      [0.24, 0.98, 0.24],
      [-0.24, 0.98, 0.24],
    ],
  };
  somebody(kit, GUESTS.landlubber, queasy, [tx, ty, tz], QUARTER);

  const [mx, my, mz] = MENDER;
  crate(kit, [mx + 0.04, my, mz], 0, [0.4, 0.38, 0.4], 0x94602f);
  const mending = seated(0.4, {
    hands: [
      [0.17, 1.0, 0.4],
      [-0.15, 0.84, 0.36],
    ],
    nod: 0.12,
  });
  somebody(kit, GUESTS.mender, mending, [mx, my, mz], -QUARTER);
  kit.box('metal', GOLD, [0.09, 0.02, 0.02], [mx - 0.46, my + 0.86, mz - 0.16], [0, 0.4, 0.3], 0);

  basket(kit, CATCH);
  const port = (z: number): Point => [-0.98, deckAt(z), z];
  crate(kit, port(0.82), 0, [0.46, 0.3, 0.4], PINE);
  crate(kit, port(1.32), 0, [0.46, 0.3, 0.4], 0x94602f);
  const [bx, by, bz] = port(0.82);
  for (let i = 0; i < 4; i++) fish(kit, [bx - 0.13 + i * 0.09, by + 0.29, bz + (i % 2) * 0.04], 0.1 - i * 0.05, 0.05);
  const [rx, ry, rz] = port(1.32);
  kit.ball('metal', 0x8fa5aa, [rx + 0.06, ry + 0.27, rz], [0.05, 0.04, 0.07]);
  kit.rod('satin', 0xf4eee0, [rx - 0.14, ry + 0.27, rz - 0.06], [rx + 0.02, ry + 0.27, rz + 0.06], 0.009);
  const [kx, ky, kz] = port(1.85);
  barrel(kit, [kx + 0.08, ky, kz], 0.21, 0.52);
  bow(kit);
}

function sparse(kit: ShowKit) {
  const { from, to, back, seat } = BENCH;
  const y = deckAt(-0.5);
  kit.box('satin', CRIMSON, [to - from, seat, 0.46], [(from + to) / 2, y + seat / 2, back + 0.24], undefined, 0);
  kit.box('satin', CRIMSON, [to - from, 0.5, 0.08], [(from + to) / 2, y + seat + 0.24, back + 0.05], undefined, 0);
  for (const z of [0.82, 1.32]) kit.box('satin', PINE, [0.46, 0.3, 0.4], [-0.98, deckAt(z) + 0.15, z], undefined, 0);
}

function painted(face: ShellFace, [a0, a1]: readonly [number, number], [y0, y1]: readonly [number, number]) {
  const sheet = new THREE.PlaneGeometry(1, 1, 8, 1);
  const { position, uv } = sheet.attributes;
  for (let i = 0; i < position.count; i++) {
    const { x, y, z } = HULL.at(face, a0 + (a1 - a0) * uv.getX(i), y0 + (y1 - y0) * uv.getY(i), 0.012);
    position.setXYZ(i, x, y, z);
  }
  sheet.computeVertexNormals();
  return boatPrints.printed(sheet, 'named');
}

const names = () => [
  painted('rear', [0.42, -0.42], [0.5, 0.71]),
  painted('left', [2.72, 1.76], [0.5, 0.74]),
  painted('right', [1.76, 2.72], [0.5, 0.74]),
];

const signs = () => {
  const hang = (name: Parameters<typeof boatPrints.printSheet>[0], [x, y, z]: Point, turn: number, lean = 0) =>
    boatPrints.printSheet(name).rotateX(lean).rotateY(turn).translate(x, y, z);
  return [
    hang('catch', [-0.4, 1.24, HOUSE.back - 0.05], Math.PI),
    hang('first', [0.3, deckAt(-0.5) + 0.17, BENCH.back + 0.445], 0),
    hang('best', [-0.98 + 0.245, deckAt(0.82) + 0.16, 0.82], QUARTER),
    hang('rest', [-0.98 + 0.245, deckAt(1.32) + 0.16, 1.32], QUARTER),
    hang('bell', [0, deckAt(2.92) + 0.4, 2.88], Math.PI),
    hang('mind', [railAt(-2.1) + 0.04, deckAt(-2.1) + 0.42, -2.1], QUARTER),
  ];
};

const eye = (x: number, floor: number, z: number) => new THREE.Vector3(x, floor + 1.7, z);

const ENTRANCE: Entrance = {
  way: ({ x, z }) => {
    const plank = eye(3.2, 0.26, -3.2);
    const onPier = Math.abs(x + BERTH.x) < 1.3 && z > -BERTH.z;
    return onPier ? [plank] : [eye(-BERTH.x, 0.1, -BERTH.z), eye(3.3, 0.26, -4.2), plank];
  },
  inside: () => [
    eye(1.25, 1, -3.12),
    ...[
      [1.05, -2.55],
      [1.06, -0.7],
      [0.42, 0.25],
      [0.36, 1.7],
    ].map(([x, z]) => eye(x, deckAt(z), z)),
  ],
  solids: [block(-1.45, -0.3, GATE.to, 1.45, 3, 3.7), block(-1.35, -0.3, -3.75, 1, 3, GATE.to)],
  roof: block(-0.85, 0, HOUSE.back, 0.85, HOUSE.head, HOUSE.front),
};

const NOTICED = 16;

/** The Marigold: a working boat, with a gull that considers itself crew. */
export function createMarigold(targetNodeId: number, fine = true): VehicleHandle {
  const group = new THREE.Group();
  group.name = `marigold-${targetNodeId}`;
  const afloat = new THREE.Group();
  group.add(afloat);
  const paint = paintMat(OCHRE, 0.02);
  paint.roughness = 0.7;
  paint.clearcoat = 0.25;
  dress(afloat, coachwork('marigold', fine, hull), { paint, parts: partsMat(fine) });
  const paints = showPaints(0xffb458, 1.8, 0.7);
  mount(
    afloat,
    showpiece('marigold-gear', fine, (kit) => {
      wheelhouse(kit);
      railing(kit);
      net(kit);
      rigging(kit);
      gull(kit);
      if (!fine) sparse(kit);
    }),
    paints
  );
  const prints = litPrints(boatPrints.picture(), { night: 0.4, day: 0.06 });
  const pasted = (sheets: THREE.BufferGeometry[]) => {
    const made = mergeGeometries(sheets);
    for (const sheet of sheets) sheet.dispose();
    return new THREE.Mesh(made, prints);
  };
  afloat.add(pasted(names()));

  const closed = new THREE.Group();
  mount(closed, showpiece('marigold-shut', fine, shut), paints);
  const cabin = furnished(wheelhouseInterior, fine, closed);
  afloat.add(cabin.inside);
  if (fine)
    afloat.add(
      new CloseUp(NOTICED, () => {
        const aboard = new THREE.Group();
        mount(aboard, showpiece('marigold-deck', true, deckhands), paints);
        aboard.add(pasted(signs()));
        return [aboard];
      })
    );

  const hinged = new THREE.Group();
  hinged.position.set(railAt(GATE.from), deckAt(GATE.from), GATE.from + 0.02);
  mount(hinged, showpiece('marigold-gate', fine, gate), paints);
  afloat.add(hinged);
  const doors = (open: number) => {
    hinged.rotation.y = -open * QUARTER;
  };
  doors(1);

  const near = new THREE.Vector3();
  const [first] = afloat.children;
  if (!prefersStillness())
    first.onBeforeRender = (_, __, camera) => {
      const t = performance.now() / 1000 + (targetNodeId % 6);
      const { x, z } = group.worldToLocal(near.setFromMatrixPosition(camera.matrixWorld));
      const away = Math.hypot(Math.max(0, Math.abs(x) - 1.4), Math.max(0, Math.abs(z) - 3.7));
      // The footing does not sway with the deck, so under the player's feet it must be still.
      const free = THREE.MathUtils.smoothstep(away, 0.4, 4);
      afloat.position.y = Math.sin(t * 0.9) * 0.04 * free;
      afloat.rotation.z = Math.sin(t * 0.75) * 0.02 * free;
      afloat.rotation.x = Math.sin(t * 0.6 + 1) * 0.01 * free;
    };
  const [x, y, z] = LANTERN;
  eveningLamp(group, { colour: 0xffb458, intensity: 0.09, reach: 5, size: 0.4 }, { x, y, z });
  const handle = makeHandle(
    group,
    hitBox(group, [3.4, 4.2, 8], 1.8),
    'river',
    targetNodeId,
    { tint: [paint], tintColor: 0xffc070, glow: [paints.glow] },
    { rideOffsetY: 1.8, rideForwardLocal: new THREE.Vector3(0, 0, 1) }
  );
  handle.entrance = ENTRANCE;
  const solids = fine ? [...MARIGOLD_ROOM.solids, ...MARIGOLD_CREW] : MARIGOLD_ROOM.solids;
  handle.room = { ...MARIGOLD_ROOM, solids, doors, roll: cabin.roll };
  return handle;
}
