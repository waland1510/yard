import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PRINT_SHEET, PRINTS, stationPrints } from './panem-station-art';
import { loft, mount, type ShowKit, showPaints, showpiece } from './panem-vehicles';
import { glazedMat, STATION_FOOTPRINT } from './station-house';
import type { Point } from './street-kit';
import type { TunnelStyle } from './tunnel';
import { hitBox } from './vehicle-assembly';
import { placeUv } from './vehicle-atlas';
import { gridUv } from './vehicle-coach';
import { eveningLamp, makeHandle, nightLit, shadowed, type VehicleHandle } from './vehicle-kit';

export const COMET_TUNNEL: TunnelStyle = {
  wall: 0x14463e,
  floor: 0x3a2a1c,
  stripe: 0xd98b2b,
  light: 0xffe2ae,
  train: false,
  room: 1,
};

const { width: W, depth: D } = STATION_FOOTPRINT;
const STONE = 0xeadbbd;
const PALE = 0xf6ecd6;
const BOTTLE = 0x1d5a48;
const COPPER = 0xd98a52;
const GOLD = 0xe2b04c;
const CORAL = 0xd9573a;
const SAFFRON = 0xf0a32e;
const TILE = 0x2a7a66;

const WALL = 4.5;
const ARCH = { half: 1.45, spring: 1.95, floor: 0.24 };
const HEAD = ARCH.spring + ARCH.half;

function facade(curve: number) {
  const front = new THREE.Shape();
  front.moveTo(-W / 2, 0);
  front.lineTo(W / 2, 0);
  front.lineTo(W / 2, WALL);
  front.lineTo(-W / 2, WALL);
  const mouth = new THREE.Path();
  mouth.moveTo(-ARCH.half, 0);
  mouth.lineTo(ARCH.half, 0);
  mouth.lineTo(ARCH.half, ARCH.spring);
  mouth.absarc(0, ARCH.spring, ARCH.half, 0, Math.PI, false);
  front.holes.push(mouth);
  return new THREE.ExtrudeGeometry(front, { depth: 0.42, bevelEnabled: false, curveSegments: curve });
}

function masonry(kit: ShowKit) {
  const { fine } = kit;
  kit.put('satin', STONE, facade(fine ? 18 : 7), [0, 0, -0.42]);
  kit.box('satin', STONE, [W, WALL, 0.3], [0, WALL / 2, -D + 0.15], undefined, 0);
  for (const side of [-1, 1]) {
    kit.box('satin', STONE, [0.3, WALL, D - 0.4], [side * (W / 2 - 0.15), WALL / 2, -D / 2 - 0.1], undefined, 0);
    for (const [i, x] of [1.95, 2.95].entries()) {
      kit.box('satin', PALE, [0.34, WALL + 0.3 - i * 0.35, 0.2], [side * x, (WALL + 0.3 - i * 0.35) / 2, 0.06]);
      kit.box('metal', GOLD, [0.4, 0.09, 0.26], [side * x, WALL + 0.34 - i * 0.35, 0.06]);
    }
    if (!fine) continue;
    for (const y of [1.35, 2.55, 3.75]) kit.box('metal', COPPER, [0.36, 0.035, 0.22], [side * 1.95, y, 0.06]);
  }
  for (const [i, wide] of [W + 0.16, W - 1.2, W - 2.8].entries()) {
    kit.box('satin', i % 2 ? PALE : STONE, [wide, 0.24, D - i * 0.7], [0, WALL + 0.12 + i * 0.24, -D / 2]);
    kit.box('metal', COPPER, [wide + 0.06, 0.05, D - i * 0.7 + 0.06], [0, WALL + 0.25 + i * 0.24, -D / 2]);
  }
  const stones = fine ? 24 : 10;
  const voussoirs = Array.from({ length: stones + 1 }, (_, i): Point => {
    const turn = (i / stones) * Math.PI;
    return [Math.cos(turn) * (ARCH.half + 0.03), ARCH.spring + Math.sin(turn) * (ARCH.half + 0.03), 0.03];
  });
  kit.tube('metal', GOLD, voussoirs, 0.06);
  for (const side of [-1, 1]) {
    kit.rod('metal', GOLD, [side * (ARCH.half + 0.03), 0, 0.03], [side * (ARCH.half + 0.03), ARCH.spring, 0.03], 0.06);
  }
}

/** A half sun of glass over the door, and a comet on the roof. */
function canopy(kit: ShowKit) {
  const rays = kit.fine ? 13 : 7;
  const [low, high] = [2.02, 3.0];
  const rib = (i: number, r: number, z: number): Point => {
    const turn = (i / rays) * Math.PI;
    return [Math.cos(turn) * r, ARCH.spring + 0.02 + Math.sin(turn) * r * 0.9, z];
  };
  for (let i = 0; i <= rays; i++) kit.rod('metal', COPPER, rib(i, ARCH.half + 0.12, 0.1), rib(i, low, 0.95), 0.02);
  for (let i = 0; i < rays; i++) {
    const [a, b, c, d] = [
      rib(i, ARCH.half + 0.12, 0.1),
      rib(i + 1, ARCH.half + 0.12, 0.1),
      rib(i, low, 0.95),
      rib(i + 1, low, 0.95),
    ];
    const pane = new THREE.BufferGeometry();
    pane.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...d], 3));
    pane.setIndex([0, 2, 1, 1, 2, 3]);
    pane.computeVertexNormals();
    kit.put('lacquer', [SAFFRON, CORAL, TILE][i % 3], pane);
    kit.rod('metal', COPPER, c, d, 0.026);
  }
  kit.ball('metal', GOLD, [0, WALL + 1.42, -0.9], 0.3);
  for (const [lean, long] of [
    [-0.34, high * 0.42],
    [0, high * 0.52],
    [0.34, high * 0.42],
  ]) {
    const tail = new THREE.ConeGeometry(0.2, long, kit.fine ? 10 : 5).translate(0, long / 2, 0).scale(1, 1, 0.5);
    kit.put('metal', COPPER, tail, [-0.08, WALL + 1.46, -0.9], [0, 0, 1.0 + lean]);
  }
  kit.rod('metal', COPPER, [0, WALL + 0.7, -0.9], [0, WALL + 1.2, -0.9], 0.07, 0.04);
}

function stairs(kit: ShowKit) {
  const { floor, half } = ARCH;
  for (const [i, z] of [0.72, 0.42].entries()) {
    const wide = half * 2 + 1.1 - i * 0.44;
    kit.box('satin', PALE, [wide, floor / 2, 0.62], [0, floor / 4 + (i * floor) / 2, z]);
    kit.box('satin', TILE, [1.2, 0.016, 0.62], [0, floor / 2 + (i * floor) / 2 + 0.006, z], undefined, 0);
    for (const x of [-0.6, 0.6])
      kit.box('satin', SAFFRON, [0.06, 0.02, 0.62], [x, floor / 2 + (i * floor) / 2 + 0.007, z], undefined, 0);
  }
  kit.box('satin', 0xcdb98f, [half * 2 + 0.1, floor, 3.6], [0, floor / 2 - 0.004, -1.7], undefined, 0);
  kit.box('satin', TILE, [1.2, 0.016, 1.7], [0, floor + 0.004, -0.8], undefined, 0);
  for (const x of [-0.6, 0.6]) kit.box('satin', SAFFRON, [0.06, 0.02, 1.7], [x, floor + 0.005, -0.8], undefined, 0);
  for (const side of [-1, 1]) {
    kit.rod('metal', GOLD, [side * 1.72, 0.12, 0.8], [side * 1.72, 1.02, 0.8], 0.035);
    kit.rod('metal', GOLD, [side * 1.72, 1.02, 0.8], [side * 1.62, 1.16, 0.1], 0.03);
    kit.ball('metal', COPPER, [side * 1.72, 1.08, 0.8], 0.075);
    const lamp: Point = [side * 2.45, 2.2, 0.18];
    kit.box('metal', COPPER, [0.16, 0.5, 0.06], [lamp[0], lamp[1], 0.03]);
    kit.ball('glow', 0xffffff, lamp, [0.12, 0.2, 0.12]);
    for (const dy of [-0.2, 0.2])
      kit.hoop('metal', GOLD, 0.075, 0.02, [lamp[0], lamp[1] + dy, 0.18], [Math.PI / 2, 0, 0]);
  }
}

/** Round, copper-banded and very sure of itself. It waits at the far end of the hall. */
function engine(kit: ShowKit) {
  const { fine } = kit;
  const y = 1.42;
  const sides = fine ? 26 : 12;
  const nose = (grow: number, from: number, to: number) =>
    loft(
      [
        { at: [0, y, -3.95] as const, w: 1.1, h: 1.12 },
        { at: [0, y, -2.7] as const, w: 1.1, h: 1.12 },
        { at: [0, y - 0.02, -2.35] as const, w: 1.05, h: 1.06 },
        { at: [0, y - 0.05, -2.02] as const, w: 0.9, h: 0.9 },
        { at: [0, y - 0.08, -1.8] as const, w: 0.66, h: 0.66 },
        { at: [0, y - 0.1, -1.68] as const, w: 0.36, h: 0.36 },
        { at: [0, y - 0.1, -1.65] as const, w: 0.02, h: 0.02 },
      ]
        .slice(from, to)
        .map(({ at, w, h }) => ({ at, w: w + grow, h: h + grow })),
      sides
    );
  kit.put('lacquer', BOTTLE, nose(0, 0, 7));
  for (const [z, r] of [
    [-2.72, 1.11],
    [-2.36, 1.06],
    [-2.02, 0.9],
  ]) {
    kit.hoop('metal', COPPER, r, 0.035, [0, y - (z > -2.4 ? 0.04 : 0), z]);
  }
  kit.hoop('metal', GOLD, 0.24, 0.045, [0, y - 0.1, -1.62]);
  const lens = new THREE.SphereGeometry(0.22, fine ? 18 : 8, fine ? 8 : 4, 0, Math.PI * 2, 0, Math.PI / 2);
  kit.put('glow', 0xffffff, lens.rotateX(Math.PI / 2).scale(1, 1, 0.5), [0, y - 0.1, -1.64]);
  for (const side of [-1, 1]) {
    const pane = new THREE.SphereGeometry(1, fine ? 12 : 6, fine ? 8 : 4);
    kit.put('lacquer', 0x101c1f, pane, [side * 0.42, y + 0.72, -2.03], [-0.75, side * 0.42, 0], [0.3, 0.17, 0.05]);
    kit.hoop('metal', COPPER, 0.27, 0.02, [side * 0.42, y + 0.73, -2.02], [-0.75, side * 0.42, 0]);
    kit.ball('glow', 0xffffff, [side * 0.6, y - 0.42, -1.82], 0.075);
  }
  kit.box('metal', COPPER, [1.7, 0.14, 0.5], [0, ARCH.floor + 0.14, -2.0]);
}

function hangPrints() {
  const print = (w: number, h: number, name: keyof typeof PRINTS, place: THREE.Matrix4) =>
    placeUv(new THREE.PlaneGeometry(w, h), PRINTS[name], ...PRINT_SHEET).applyMatrix4(place);
  const flank = (side: number, x: number, y: number) =>
    new THREE.Matrix4()
      .makeRotationY((side * Math.PI) / 2)
      .setPosition((side * W) / 2, 0, -D / 2)
      .multiply(new THREE.Matrix4().makeTranslation(x, y, 0.03));
  const made = [
    print(3.3, 0.48, 'name', new THREE.Matrix4().makeTranslation(0, 4.06, 0.09)),
    print(0.84, 0.24, 'engine', new THREE.Matrix4().makeRotationX(-0.62).setPosition(0, 1.79, -1.64)),
  ];
  for (const side of [-1, 1]) {
    made.push(print(1.1, 1.65, side < 0 ? 'late' : 'hats', flank(side, -0.95, 1.8)));
    made.push(print(1.7, 0.85, 'board', flank(side, 0.85, 2.2)));
  }
  return mergeGeometries(made);
}

export function createCometStation(targetNodeId: number, fine = true): VehicleHandle {
  const group = new THREE.Group();
  group.name = `comet-line-${targetNodeId}`;
  const paints = showPaints(0xffc070, 1.6, 1);
  mount(
    group,
    showpiece('comet-station', fine, (kit) => {
      masonry(kit);
      canopy(kit);
      stairs(kit);
      engine(kit);
    }),
    paints
  );

  const tiles = glazedMat(fine);
  tiles.color.setHex(TILE);
  const wainscot = [-1, 1].flatMap((side) => [
    new THREE.BoxGeometry(0.08, 1.0, D).translate((side * W) / 2, 0.5, -D / 2),
    new THREE.BoxGeometry(W / 2 - ARCH.half - 0.1, 1.0, 0.08).translate(
      side * (W / 4 + ARCH.half / 2 + 0.05),
      0.5,
      0.02
    ),
    new THREE.BoxGeometry(0.06, HEAD, 3.7).translate(side * (ARCH.half + 0.03), HEAD / 2, -2.25),
  ]);
  const back = new THREE.BoxGeometry(ARCH.half * 2, HEAD, 0.06).translate(0, HEAD / 2, -4.1);
  const roof = new THREE.BoxGeometry(ARCH.half * 2 + 0.1, 0.06, 3.7).translate(0, HEAD + 0.03, -2.25);
  const lined = mergeGeometries([...wainscot, back, roof].map(gridUv));
  for (const piece of [...wainscot, back, roof]) piece.dispose();
  group.add(shadowed(new THREE.Mesh(lined, tiles), true));

  const map = stationPrints();
  const print = nightLit(
    new THREE.MeshStandardMaterial({ map, emissive: 0xffffff, emissiveMap: map, roughness: 0.6 }),
    { night: 0.8, day: 0.3 }
  );
  const signs = new THREE.Mesh(hangPrints(), print);
  signs.name = 'signs';
  group.add(signs);
  eveningLamp(group, { colour: 0xffc070, intensity: 0.14, reach: 7, size: 0.8 }, { x: 0, y: 2.4, z: 0.5 });

  return makeHandle(
    group,
    hitBox(group, [W + 0.4, 6, D + 1.6], 3, -D / 2 + 0.6),
    'underground',
    targetNodeId,
    { tint: [tiles], tintColor: 0xffc070, glow: [paints.glow, print] },
    { rideOffsetY: 0.4, rideForwardLocal: new THREE.Vector3(0, 0, -1), tunnelStyle: COMET_TUNNEL }
  );
}
