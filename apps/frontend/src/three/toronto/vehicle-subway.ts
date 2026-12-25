import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mount, type ShowKit, showPaints, showpiece } from '../panem-vehicles';
import { glazedMat, STATION_FOOTPRINT } from '../station-house';
import type { Point } from '../street-kit';
import type { TunnelStyle } from '../tunnel';
import { hitBox } from '../vehicle-assembly';
import { gridUv } from '../vehicle-coach';
import { eveningLamp, makeHandle, nightLit, shadowed, type VehicleHandle } from '../vehicle-kit';
import { STAIRWELL, stairwellArt } from './vehicle-art-stairs';
import { leaningRaccoon } from './vehicle-critters';
import { Prints, placed } from './vehicle-prints';

const { width: W, depth: D } = STATION_FOOTPRINT;
const CONCRETE = 0xb9b6ad;
const WORN = 0x9b988f;
const DARK = 0x23282d;
const STEEL = 0xa9b2b8;
const TILE = 0xe9c873;
const TEAL = 0x1b7f86;
const RED = 0xa5222b;
const SAFETY = 0xf58220;
const SNOW = 0xf4f8fb;

const FLOOR = 0.17;
const DOOR = { half: 1.7, head: 2.78 };
const ROOF = 3.46;
const EAVE = 0.95;
const PIT = -2.1;
const NAME = { w: 4.3, h: 0.86, y: ROOF + 0.74 };
const EASEL = { x: -0.98, z: 0.4, yaw: 0.12 };
const TOTEM: Point = [W / 2 - 0.3, 0, 2];

function pavilion(kit: ShowKit) {
  const { fine } = kit;
  kit.box('satin', WORN, [W, FLOOR, 3.2], [0, FLOOR / 2, -0.75], undefined, 0.03);
  kit.box('satin', CONCRETE, [W, ROOF, 0.25], [0, ROOF / 2, 0.125 - D], undefined, 0);
  for (const side of [-1, 1]) {
    kit.box('satin', CONCRETE, [0.22, ROOF, D - 0.3], [side * (W / 2 - 0.11), ROOF / 2, -D / 2], undefined, 0);
    kit.box(
      'satin',
      CONCRETE,
      [0.14, DOOR.head, 2.1],
      [side * (DOOR.half + 0.07), DOOR.head / 2, PIT / 2],
      undefined,
      0
    );
    kit.rod('satin', CONCRETE, [side * 2.75, 0, 0.66], [side * 2.75, ROOF, 0.66], 0.11);
  }
  kit.box('satin', CONCRETE, [W + 0.2, 0.34, D + EAVE], [0, ROOF + 0.17, (EAVE - D) / 2], undefined, 0.04);
  kit.box('satin', DARK, [W + 0.02, 0.04, D + EAVE - 0.2], [0, ROOF - 0.01, (EAVE - D) / 2], undefined, 0);
  kit.box('satin', DARK, [DOOR.half * 2, 0.08, 2.1], [0, DOOR.head + 0.04, PIT / 2], undefined, 0);
  const panes = fine ? 7 : 4;
  for (let i = 0; i < panes; i++) {
    const wide = (W - 0.5) / panes;
    const x = (i - (panes - 1) / 2) * wide;
    kit.box('glow', 0xffffff, [wide - 0.07, 0.44, 0.03], [x, DOOR.head + 0.38, 0.0], undefined, 0);
  }
  kit.box('metal', STEEL, [W - 0.4, 0.06, 0.12], [0, DOOR.head + 0.11, 0.02], undefined, 0);
  for (const y of [0.28, 0.42])
    kit.box('lacquer', y > 0.3 ? RED : TEAL, [W + 0.22, 0.05, 0.03], [0, ROOF + y - 0.1, EAVE + 0.01]);
  for (const x of [-2.1, -0.7, 0.7, 2.1])
    kit.ball('glow', 0xffffff, [x, ROOF - 0.05, 0.45], fine ? [0.11, 0.05, 0.11] : [0.12, 0.05, 0.12]);
  for (const [x, z, size] of [
    [-2.5, 0.2, 0.62],
    [2.3, 0.35, 0.5],
    [2.85, -0.5, 0.42],
  ])
    kit.ball('satin', SNOW, [x, ROOF + 0.34, z], [size, 0.11, size * 0.7]);
}

function sign(kit: ShowKit) {
  const { w, h, y } = NAME;
  kit.box('satin', DARK, [w + 0.16, h + 0.16, 0.16], [0, y, EAVE - 0.22], undefined, 0.03);
  for (const x of [-1.5, 1.5]) kit.rod('satin', DARK, [x, ROOF + 0.3, EAVE - 0.7], [x, y + 0.2, EAVE - 0.3], 0.03);
  placed(kit, [1.35, y + h / 2 + 0.08, EAVE - 0.2], [0, -0.15, 0], leaningRaccoon);
  const [x, , z] = TOTEM;
  kit.rod('satin', DARK, [x, 0, z], [x, 2.4, z], 0.065);
  kit.put('satin', DARK, new THREE.CylinderGeometry(0.12, 0.17, 0.3, kit.fine ? 12 : 6), [x, 0.15, z]);
  kit.box('satin', DARK, [1.0, 1.46, 0.16], [x, 3.05, z], undefined, 0.04);
}

function wayDown(kit: ShowKit) {
  const { fine } = kit;
  kit.box('lacquer', 0xffcf4a, [DOOR.half * 2 - 0.1, 0.012, 0.32], [0, FLOOR + 0.004, PIT + 0.24], undefined, 0);
  for (const x of [-1.6, -0.1, 0.1, 1.6]) {
    if (!fine && Math.abs(x) < 1) continue;
    kit.tube(
      'satin',
      DARK,
      [
        [x, FLOOR + 0.86, PIT + 0.02],
        [x, FLOOR + 0.92, PIT + 0.5],
        [x, FLOOR + 0.78, PIT + 0.62],
        [x, FLOOR + 0.62, PIT + 0.52],
      ],
      0.034
    );
    kit.rod('metal', STEEL, [x, FLOOR, PIT + 0.45], [x, FLOOR + 0.88, PIT + 0.45], 0.022);
  }
  barrier(kit);
}

function barrier(kit: ShowKit) {
  const { fine } = kit;
  const [x, z] = [-0.86, PIT + 1.0];
  for (const side of [-1, 1]) {
    for (const dz of [-0.16, 0.16])
      kit.rod('satin', DARK, [x + side * 0.6, FLOOR, z + dz], [x + side * 0.6, FLOOR + 0.92, z], 0.02);
  }
  const stripes = fine ? 8 : 4;
  for (let i = 0; i < stripes; i++) {
    const wide = 1.36 / stripes;
    const spot: Point = [x + (i - (stripes - 1) / 2) * wide, FLOOR + 0.8, z + 0.02];
    kit.box('satin', i % 2 ? 0xfaf6ea : SAFETY, [wide, 0.2, 0.04], spot, undefined, 0);
  }
  const [cx, cz] = [0.62, PIT + 1.1];
  kit.put('satin', SAFETY, new THREE.ConeGeometry(0.15, 0.5, fine ? 14 : 6), [cx, FLOOR + 0.27, cz]);
  kit.put('satin', 0xfaf6ea, new THREE.CylinderGeometry(0.075, 0.105, 0.11, fine ? 14 : 6), [cx, FLOOR + 0.31, cz]);
  kit.box('satin', SAFETY, [0.38, 0.03, 0.38], [cx, FLOOR + 0.015, cz], undefined, 0);
}

function easel(kit: ShowKit) {
  placed(kit, [EASEL.x, FLOOR, EASEL.z], [0, EASEL.yaw, 0], (own) => {
    for (const side of [-1, 1]) {
      own.rod('satin', DARK, [side * 0.5, 0, 0.09], [side * 0.5, 1.5, -0.13], 0.02);
      own.rod('satin', DARK, [side * 0.5, 0, -0.36], [side * 0.5, 1.42, -0.13], 0.018);
    }
    own.box('satin', DARK, [1.24, 0.94, 0.035], [0, 0.98, 0.0], [-0.14, 0, 0]);
  });
}

function posterFrames(kit: ShowKit) {
  for (const side of [-1, 1]) kit.box('metal', STEEL, [0.94, 1.24, 0.05], [side * 2.44, 1.62, 0.05], undefined, 0.015);
  kit.box('satin', DARK, [1.62, 0.84, 0.1], [0, DOOR.head - 0.42, -0.75], undefined, 0.03);
}

function hangPrints() {
  const [x, , z] = TOTEM;
  return new Prints()
    .hang('subway', 'lit', [NAME.w, NAME.h], [0, NAME.y, EAVE - 0.135])
    .hang('totem', 'lit', [0.9, 1.35], [x, 3.05, z + 0.085])
    .hang('totem', 'lit', [0.9, 1.35], [x, 3.05, z - 0.085], [0, Math.PI, 0])
    .hang('board', 'lit', [1.52, 0.76], [0, DOOR.head - 0.42, -0.695])
    .hang('rush', 'paper', [0.84, 1.14], [-2.44, 1.62, 0.08])
    .hang('commuters', 'paper', [0.84, 1.14], [2.44, 1.62, 0.08])
    .hang('paper', 'paper', [1.18, 0.885], [EASEL.x + 0.005, FLOOR + 0.985, EASEL.z + 0.025], [-0.14, EASEL.yaw, 0]);
}

function tiled() {
  const wing = W / 2 - DOOR.half - 0.14;
  const walls = [-1, 1].flatMap((side) => [
    new THREE.BoxGeometry(wing, DOOR.head + 0.1, 0.14).translate(
      side * (DOOR.half + 0.14 + wing / 2),
      DOOR.head / 2 + 0.05,
      -0.05
    ),
    new THREE.BoxGeometry(0.03, DOOR.head, 2.05).translate(side * (DOOR.half - 0.012), DOOR.head / 2, PIT / 2),
    new THREE.BoxGeometry(0.04, 1.5, D - 0.2).translate(side * (W / 2 + 0.01), 1.4, -D / 2),
  ]);
  const made = mergeGeometries(walls.map(gridUv));
  for (const piece of walls) piece.dispose();
  return made;
}

function stripes(kit: ShowKit) {
  const wing = W / 2 - DOOR.half - 0.14;
  for (const side of [-1, 1]) {
    for (const [y, tall, colour] of [
      [0.84, 0.16, TEAL],
      [0.7, 0.06, RED],
    ]) {
      kit.box('lacquer', colour, [wing, tall, 0.02], [side * (DOOR.half + 0.14 + wing / 2), y, 0.028], undefined, 0);
      kit.box('lacquer', colour, [0.02, tall, D - 0.2], [side * (W / 2 + 0.035), y, -D / 2], undefined, 0);
    }
  }
}

const SUBWAY_TUNNEL: TunnelStyle = {
  wall: 0x30322f,
  floor: 0x2b2c2a,
  stripe: 0x3f413d,
  light: 0xfff0c8,
  train: false,
  room: 1,
};

export function createSubway(targetNodeId: number, fine = true): VehicleHandle {
  const group = new THREE.Group();
  group.name = `subway-${targetNodeId}`;
  const paints = showPaints(0xffe2ac, 1.5, 0.9);
  mount(
    group,
    showpiece('subway', fine, (kit) => {
      pavilion(kit);
      sign(kit);
      wayDown(kit);
      easel(kit);
      posterFrames(kit);
      stripes(kit);
    }),
    paints
  );
  const tiles = glazedMat(fine);
  tiles.color.setHex(TILE);
  group.add(shadowed(new THREE.Mesh(tiled(), tiles), true));

  const map = stairwellArt();
  const depths = nightLit(
    new THREE.MeshStandardMaterial({ map, emissive: 0xffffff, emissiveMap: map, roughness: 0.9 }),
    { night: 0.62, day: 0.4 }
  );
  const picture = new THREE.PlaneGeometry(STAIRWELL.half * 2, STAIRWELL.tall);
  const stairwell = new THREE.Mesh(picture.translate(0, FLOOR + STAIRWELL.tall / 2, PIT), depths);
  stairwell.name = 'stairwell';
  group.add(stairwell);
  const lit = hangPrints().mount(group);
  eveningLamp(group, { colour: 0xffe2ac, intensity: 0.14, reach: 7, size: 0.8 }, { x: 0, y: 2.6, z: 0.6 });

  return makeHandle(
    group,
    hitBox(group, [W + 0.4, 6, D + 1.6], 3, -D / 2 + 0.6),
    'underground',
    targetNodeId,
    { tint: [tiles], tintColor: 0xffc070, glow: [paints.glow, depths, ...lit] },
    { rideOffsetY: 0.4, rideForwardLocal: new THREE.Vector3(0, 0, -1), tunnelStyle: SUBWAY_TUNNEL }
  );
}
