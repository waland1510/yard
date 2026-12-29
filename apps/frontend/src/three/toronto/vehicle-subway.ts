import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mount, type ShowKit, showPaints, showpiece } from '../panem-vehicles';
import { glazedMat } from '../station-house';
import type { StillLook } from '../still-figure';
import type { Point } from '../street-kit';
import { joinTheTube } from '../tube-ride';
import type { TunnelStyle } from '../tunnel';
import { hitBox } from '../vehicle-assembly';
import { gridUv } from '../vehicle-coach';
import { eveningLamp, makeHandle, shadowed, type VehicleHandle } from '../vehicle-kit';
import { STATION_ENTRANCE } from './room-station';
import { subwayHall } from './room-station-hall';
import { SUBWAY_LIVERY, subwayCarriage } from './room-subway';
import { leaningRaccoon } from './vehicle-critters';
import { Prints, placed } from './vehicle-prints';
import { APRON, D, DOOR, FLOOR, HALL, ROOF, W } from './vehicle-subway-plan';

const CONCRETE = 0xb9b6ad;
const WORN = 0x9b988f;
const DARK = 0x23282d;
const STEEL = 0xa9b2b8;
const TILE = 0xe9c873;
const TEAL = 0x1b7f86;
const RED = 0xa5222b;
const SNOW = 0xf4f8fb;

const EAVE = 0.95;
const SILL = -HALL.front;
const NAME = { w: 4.3, h: 0.86, y: ROOF + 0.74 };
const TOTEM: Point = [W / 2 - 0.3, 0, 2];

function pavilion(kit: ShowKit) {
  const { fine } = kit;
  kit.box('satin', WORN, [W, FLOOR, APRON - 0.02], [0, FLOOR / 2, (APRON + 0.02) / 2], undefined, 0.03);
  kit.box('satin', CONCRETE, [W, ROOF, 0.25], [0, ROOF / 2, 0.125 - D], undefined, 0);
  for (const side of [-1, 1]) {
    kit.box('satin', CONCRETE, [0.22, ROOF, D - 0.3], [side * (W / 2 - 0.11), ROOF / 2, -D / 2], undefined, 0);
    kit.box(
      'satin',
      CONCRETE,
      [0.14, DOOR.head, SILL],
      [side * (DOOR.half + 0.07), DOOR.head / 2, -SILL / 2],
      undefined,
      0
    );
    kit.rod('satin', CONCRETE, [side * 2.75, 0, 0.66], [side * 2.75, ROOF, 0.66], 0.11);
  }
  kit.box('satin', CONCRETE, [W + 0.2, 0.34, D + EAVE], [0, ROOF + 0.17, (EAVE - D) / 2], undefined, 0.04);
  kit.box('satin', DARK, [W + 0.02, 0.04, D + EAVE - 0.2], [0, ROOF - 0.01, (EAVE - D) / 2], undefined, 0);
  kit.box('satin', DARK, [DOOR.half * 2, 0.08, SILL], [0, DOOR.head + 0.04, -SILL / 2], undefined, 0);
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

function posterFrames(kit: ShowKit) {
  for (const side of [-1, 1]) kit.box('metal', STEEL, [0.94, 1.24, 0.05], [side * 2.44, 1.62, 0.05], undefined, 0.015);
}

function hangPrints() {
  const [x, , z] = TOTEM;
  return new Prints()
    .hang('subway', 'lit', [NAME.w, NAME.h], [0, NAME.y, EAVE - 0.135])
    .hang('totem', 'lit', [0.9, 1.35], [x, 3.05, z + 0.085])
    .hang('totem', 'lit', [0.9, 1.35], [x, 3.05, z - 0.085], [0, Math.PI, 0])
    .hang('rush', 'paper', [0.84, 1.14], [-2.44, 1.62, 0.08])
    .hang('commuters', 'paper', [0.84, 1.14], [2.44, 1.62, 0.08]);
}

function tiled() {
  const wing = W / 2 - DOOR.half - 0.14;
  const walls = [-1, 1].flatMap((side) => [
    new THREE.BoxGeometry(wing, DOOR.head + 0.1, 0.14).translate(
      side * (DOOR.half + 0.14 + wing / 2),
      DOOR.head / 2 + 0.05,
      -0.05
    ),
    new THREE.BoxGeometry(0.03, DOOR.head, SILL - 0.02).translate(side * (DOOR.half - 0.012), DOOR.head / 2, -SILL / 2),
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

export const ON_THE_PLATFORM: readonly StillLook[] = [
  {
    skin: 0xc98f6c,
    hair: 0x3b231a,
    hairstyle: 'long',
    cut: 'coat',
    coat: 0xb8612e,
    legs: 0x2f2a33,
    shoes: 0x2a1a14,
    shirt: 0xefe5d2,
    hat: { kind: 'brim', colour: 0x4a2f26 },
    scarf: 0xd9d4c8,
  },
  {
    skin: 0xe2b190,
    hair: 0xb9b4aa,
    hairstyle: 'crop',
    cut: 'coat',
    coat: 0x353a42,
    legs: 0x23262d,
    shoes: 0x14110f,
    shirt: 0xe4e6e8,
    beard: true,
    scarf: 0xd7a32f,
  },
  {
    skin: 0x7a4e36,
    hair: 0x1a1411,
    hairstyle: 'curls',
    cut: 'jacket',
    coat: 0x1f7f7b,
    legs: 0x39496a,
    shoes: 0xe6e1d6,
    shirt: 0xf2ead9,
  },
  {
    skin: 0xf0c7aa,
    hair: 0xc99a55,
    hairstyle: 'tail',
    cut: 'coat',
    coat: 0xc98196,
    legs: 0x4b3a4e,
    shoes: 0x3a2430,
    shirt: 0xf4ece0,
    hat: { kind: 'beanie', colour: 0x6f2f4c },
  },
  {
    skin: 0xb77f5c,
    hair: 0x7a3b22,
    hairstyle: 'crop',
    cut: 'jacket',
    coat: 0x8f9aa3,
    legs: 0x2b2d33,
    shoes: 0x5a3a24,
    shirt: 0x2f3c5c,
    hat: { kind: 'cap', colour: 0x24365a },
    scarf: 0x24365a,
  },
];

const SUBWAY_TUNNEL: TunnelStyle = {
  wall: 0x30322f,
  floor: 0x2b2c2a,
  stripe: 0x3f413d,
  light: 0xfff0c8,
  train: false,
  room: 1,
  carriage: subwayCarriage,
  livery: SUBWAY_LIVERY,
  station: {
    theme: 'toronto',
    people: ON_THE_PLATFORM,
    tile: 0xe3bd62,
    foot: 0x17555b,
    line: 0xa5222b,
    dado: TEAL,
    vault: 0xe6dfcd,
  },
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
      posterFrames(kit);
      stripes(kit);
    }),
    paints
  );
  const tiles = glazedMat(fine);
  tiles.color.setHex(TILE);
  group.add(shadowed(new THREE.Mesh(tiled(), tiles), true));

  const lit = hangPrints().mount(group);
  group.add(...subwayHall(fine));
  eveningLamp(group, { colour: 0xffe2ac, intensity: 0.14, reach: 7, size: 0.8 }, { x: 0, y: 2.6, z: 0.6 });

  const handle = makeHandle(
    group,
    hitBox(group, [W + 0.4, 6, D + 1.6], 3, -D / 2 + 0.6),
    'underground',
    targetNodeId,
    { tint: [tiles], tintColor: 0xffc070, glow: [paints.glow, ...lit] },
    { rideOffsetY: 0.4, rideForwardLocal: new THREE.Vector3(0, 0, -1), tunnelStyle: SUBWAY_TUNNEL }
  );
  handle.entrance = STATION_ENTRANCE;
  joinTheTube(handle, fine);
  return handle;
}
