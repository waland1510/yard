import * as THREE from 'three';
import { mount, type ShowKit, showPaints, showpiece, vec, whileDrawn } from './panem-vehicles';
import type { Point } from './street-kit';
import { dress, hitBox } from './vehicle-assembly';
import { partsMat } from './vehicle-atlas';
import { deckRail, hullShell, layHull } from './vehicle-boats';
import { coachwork } from './vehicle-coach';
import { eveningLamp, makeHandle, paintMat, type VehicleHandle } from './vehicle-kit';

const OCHRE = 0xa86f26;
const CREAM = 0xf0e6cf;
const GREEN = 0x3f6b4c;
const TIMBER = 0x7a4d2c;
const ROPE = 0xc6a871;
const NET = 0x3f6f6a;
const CORAL = 0xd9573a;
const IRON = 0x2c3030;
const SILVER = 0xb9c6c8;

const HULL = hullShell({ width: 2.9, top: 0.94, stern: -3.4, bow: 4.0, sheer: 0.62 });
const DECK = 0.9;
const LANTERN: Point = [0.62, 2.18, -2.5];

function wheelhouse(kit: ShowKit) {
  const { fine } = kit;
  const [z, front, back] = [-1.35, -0.62, -2.08];
  for (const [x, dz, turn] of [
    [0.74, 0, 0],
    [-0.74, 0, 0],
    [0, 0.72, Math.PI / 2],
    [0, -0.72, Math.PI / 2],
  ]) {
    const long = turn ? 1.5 : 1.46;
    const boards = fine ? 7 : 2;
    for (let i = 0; i < boards; i++) {
      const along = ((i + 0.5) / boards - 0.5) * long;
      const at: Point = turn ? [along, DECK + 0.36, z + dz] : [x, DECK + 0.36, z + along];
      const size: Point = turn ? [long / boards - 0.012, 0.8, 0.07] : [0.07, 0.8, long / boards - 0.012];
      kit.box('satin', i % 3 === 1 ? 0xe4d8bd : CREAM, size, at, undefined, 0.012);
    }
  }
  for (const x of [-0.74, 0.74]) {
    for (const post of [front, back]) kit.box('satin', GREEN, [0.09, 1.6, 0.09], [x, DECK + 0.78, post]);
    kit.box('satin', GREEN, [0.1, 0.07, 1.54], [x, DECK + 0.79, z]);
    kit.box('satin', GREEN, [0.05, 0.72, 0.06], [x, DECK + 1.15, z]);
  }
  for (const post of [front, back]) {
    kit.box('satin', GREEN, [1.54, 0.07, 0.1], [0, DECK + 0.79, post]);
    kit.box('satin', GREEN, [0.06, 0.72, 0.05], [0, DECK + 1.15, post]);
  }
  kit.box('satin', CORAL, [1.84, 0.09, 1.86], [0, DECK + 1.6, z + 0.03], [-0.05, 0, 0], 0.035);
  kit.box('satin', CREAM, [1.9, 0.035, 1.92], [0, DECK + 1.55, z + 0.03], [-0.05, 0, 0], 0);
  kit.hoop('satin', TIMBER, 0.2, 0.022, [0, DECK + 0.84, -0.9], [-0.35, 0, 0]);
  kit.rod('metal', IRON, [-0.45, DECK + 1.6, -1.8], [-0.45, DECK + 2.1, -1.84], 0.07, 0.06);
  kit.put('metal', IRON, new THREE.ConeGeometry(0.12, 0.1, fine ? 12 : 6), [-0.45, DECK + 2.18, -1.845]);
}

function net(kit: ShowKit) {
  const [across, down] = kit.fine ? [10, 6] : [4, 2];
  const sag = (u: number, v: number): Point => [
    -0.1 + Math.sin(u * Math.PI) * 0.1 + v * 0.12,
    3.1 - v * 1.45 - Math.sin(u * Math.PI) * 0.36 - 0.12 * Math.sin(u * 9) * v,
    0.5 + u * 2.3 - v * 0.12 * Math.cos(u * 3),
  ];
  for (let i = 0; i <= across; i++) {
    for (const v of [0, 0.5]) kit.thread(NET, sag(i / across, v), sag(i / across, v + 0.5), 0.011);
  }
  const pieces = kit.fine ? 8 : 4;
  for (let j = 0; j <= down; j++) {
    for (let k = 0; k < pieces; k++) {
      kit.thread(j ? NET : ROPE, sag(k / pieces, j / down), sag((k + 1) / pieces, j / down), j ? 0.011 : 0.022);
    }
  }
  const floats = kit.fine ? 9 : 4;
  for (let i = 0; i < floats; i++) {
    kit.ball('lacquer', i % 2 ? CORAL : CREAM, sag((i + 0.5) / floats, 1), [0.075, 0.065, 0.075]);
  }
}

function fish(kit: ShowKit, at: Point, turn: number, lean: number) {
  const place = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(lean, turn, 0));
  const spot = (x: number, y: number, z: number): Point => {
    const { x: px, y: py, z: pz } = new THREE.Vector3(x, y, z).applyMatrix4(place).add(vec(at));
    return [px, py, pz];
  };
  const body = new THREE.SphereGeometry(1, kit.fine ? 10 : 5, kit.fine ? 7 : 4);
  kit.put('metal', SILVER, body, at, [lean, turn, 0], [0.035, 0.055, 0.17]);
  kit.put(
    'metal',
    0x8fa5aa,
    new THREE.ConeGeometry(0.055, 0.1, 4),
    spot(0, 0, -0.2),
    [lean + Math.PI / 2, turn, 0],
    [0.4, 1, 1]
  );
}

function catches(kit: ShowKit) {
  const { fine } = kit;
  const at: Point = [-0.62, DECK + 0.02, 1.0];
  const wicker = new THREE.CylinderGeometry(0.34, 0.26, 0.34, fine ? 18 : 8, 1, true);
  kit.put('satin', 0xb98a4e, wicker, [at[0], at[1] + 0.17, at[2]]);
  for (const y of fine ? [0.06, 0.16, 0.26] : []) {
    kit.hoop('satin', 0x94683a, 0.268 + y * 0.22, 0.018, [at[0], at[1] + y, at[2]], [Math.PI / 2, 0, 0]);
  }
  kit.hoop('satin', 0x94683a, 0.34, 0.028, [at[0], at[1] + 0.34, at[2]], [Math.PI / 2, 0, 0]);
  const haul = fine ? 9 : 4;
  for (let i = 0; i < haul; i++) {
    const turn = i * 2.4;
    const out = 0.05 + (i % 3) * 0.07;
    fish(
      kit,
      [at[0] + Math.cos(turn) * out, at[1] + 0.36 + (i % 2) * 0.05, at[2] + Math.sin(turn) * out],
      turn,
      -0.5 + (i % 4) * 0.3
    );
  }
  const coils = fine ? 5 : 2;
  for (let i = 0; i < coils; i++) {
    kit.hoop(
      'satin',
      i % 2 ? 0xb39560 : ROPE,
      0.25 - i * 0.02,
      0.034,
      [0.55, DECK + 0.04 + i * 0.055, 1.9],
      [Math.PI / 2, 0, 0]
    );
  }
  kit.tube(
    'satin',
    ROPE,
    [
      [0.33, DECK + 0.05, 1.95],
      [0.2, DECK + 0.04, 2.4],
      [0.05, DECK + 0.3, 2.9],
      [0, DECK + 0.5, 3.1],
    ],
    0.022
  );
  kit.rod('satin', TIMBER, [0, DECK, 3.12], [0, DECK + 0.62, 3.12], 0.07);
  for (const [i, x] of [0.5, 0.78].entries()) {
    kit.box('satin', i ? 0xa9743f : 0x94602f, [0.42, 0.24, 0.34], [x, DECK + 0.14 + i * 0.25, 0.75 + i * 0.05]);
  }
}

function rigging(kit: ShowKit) {
  const { fine } = kit;
  kit.rod('satin', TIMBER, [-0.12, DECK, 0.4], [-0.12, 3.75, 0.32], 0.06, 0.04);
  kit.rod('satin', TIMBER, [-0.12, 3.1, 0.4], [-0.12, 3.1, 2.95], 0.036);
  kit.rod('satin', ROPE, [-0.12, 3.65, 0.34], [-0.12, 3.12, 2.9], 0.012);
  kit.rod('satin', ROPE, [-0.12, 3.65, 0.34], [0, 1.72, 3.85], 0.012);
  const hookFoot: Point = [0.98, 1.1, -2.9];
  const hookTip: Point = [0.98, 1.6, 0.7];
  kit.rod('satin', 0xa9743f, hookFoot, hookTip, 0.024);
  kit.tube(
    'metal',
    IRON,
    [
      [0.98, 1.6, 0.68],
      [0.98, 1.66, 0.88],
      [0.98, 1.56, 0.98],
      [0.98, 1.47, 0.9],
    ],
    0.018
  );
  const [x, y, z] = LANTERN;
  kit.rod('metal', IRON, [x, DECK, z], [x, y + 0.36, z], 0.024);
  kit.tube(
    'metal',
    IRON,
    [
      [x, y + 0.34, z],
      [x, y + 0.42, z - 0.1],
      [x, y + 0.22, z - 0.2],
    ],
    0.016
  );
  kit.ball('glow', 0xffffff, [x, y, z - 0.2], [0.085, 0.11, 0.085]);
  for (const dy of [-0.13, 0.13]) {
    kit.put('metal', 0xd98a52, new THREE.CylinderGeometry(0.07, 0.11, 0.05, fine ? 12 : 6), [x, y + dy, z - 0.2]);
  }
  for (const side of [-1, 1]) {
    for (const [i, along] of [-2.2, -0.6, 1.0].entries()) {
      const spot = HULL.at(side === 1 ? 'left' : 'right', along, 0.5, 0.09);
      kit.ball('lacquer', i % 2 ? CREAM : CORAL, [spot.x, spot.y, spot.z], [0.1, 0.19, 0.1]);
      if (fine) kit.rod('satin', ROPE, [spot.x, spot.y + 0.17, spot.z], [spot.x * 0.97, 1.02, spot.z], 0.012);
    }
  }
}

function gull(kit: ShowKit) {
  const at: Point = [0.3, 2.62, -1.2];
  kit.ball('satin', 0xf6f2e8, at, [0.08, 0.085, 0.16]);
  kit.ball('satin', 0xf6f2e8, [at[0], at[1] + 0.12, at[2] + 0.12], 0.056);
  kit.put(
    'satin',
    0xe39a2a,
    new THREE.ConeGeometry(0.018, 0.075, 5),
    [at[0], at[1] + 0.115, at[2] + 0.195],
    [Math.PI / 2, 0, 0]
  );
  for (const side of [-1, 1]) {
    kit.ball('satin', 0x9aa3a8, [at[0] + side * 0.065, at[1] + 0.02, at[2] - 0.03], [0.026, 0.055, 0.16]);
    kit.rod('satin', 0xe39a2a, [at[0] + side * 0.03, at[1] - 0.14, at[2]], [at[0] + side * 0.03, at[1], at[2]], 0.009);
    kit.ball('satin', 0x16161a, [at[0] + side * 0.043, at[1] + 0.135, at[2] + 0.15], 0.009);
  }
}

/** The Marigold: a working boat, with a gull that considers itself crew. */
export function createMarigold(targetNodeId: number, fine = true): VehicleHandle {
  const group = new THREE.Group();
  group.name = `marigold-${targetNodeId}`;
  const afloat = new THREE.Group();
  group.add(afloat);
  const paint = paintMat(OCHRE, 0.02);
  paint.roughness = 0.7;
  paint.clearcoat = 0.25;
  dress(
    afloat,
    coachwork('marigold', fine, (kit) => {
      layHull(kit, HULL, 'cream');
      if (fine) deckRail(kit, HULL, 'wood', -3.1, 0.34);
    }),
    { paint, parts: partsMat(fine) }
  );
  const paints = showPaints(0xffb458, 1.8, 0.7);
  mount(
    afloat,
    showpiece('marigold-gear', fine, (kit) => {
      wheelhouse(kit);
      net(kit);
      catches(kit);
      rigging(kit);
      gull(kit);
    }),
    paints
  );
  const [gear] = afloat.children;
  whileDrawn(gear, (seconds) => {
    const t = seconds + (targetNodeId % 6);
    afloat.position.y = Math.sin(t * 0.9) * 0.04;
    afloat.rotation.z = Math.sin(t * 0.75) * 0.02;
    afloat.rotation.x = Math.sin(t * 0.6 + 1) * 0.01;
  });
  const [x, y, z] = LANTERN;
  eveningLamp(group, { colour: 0xffb458, intensity: 0.09, reach: 5, size: 0.4 }, { x, y, z: z - 0.2 });
  return makeHandle(
    group,
    hitBox(group, [3.4, 3.8, 8], 1.6),
    'river',
    targetNodeId,
    { tint: [paint], tintColor: 0xffc070, glow: [paints.glow] },
    { rideOffsetY: 1.8, rideForwardLocal: new THREE.Vector3(0, 0, 1) }
  );
}
