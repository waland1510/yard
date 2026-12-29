import * as THREE from 'three';
import { makeTextTexture } from './canvas-textures';
import { slideInterior } from './dream/room-slide';
import {
  BOARDS,
  course,
  DEEP,
  DOORWAY,
  girth,
  MAT,
  overDoor,
  POSTS,
  SLIDE_ENTRANCE,
  SLIDE_ROOM,
  TOWER,
  WIDE,
  YARD_WALL,
} from './dream/room-slide-plan';
import { slideMouth } from './dream/room-slide-wall';
import { slideYard } from './dream/room-slide-yard';
import { slideRide } from './dream/slide-ride';
import { furnished } from './interior';
import { markLamp } from './lamp-light';
import type { Profile } from './lathe';
import { glazedMat } from './station-house';
import { BULB, type Point, StreetKit } from './street-kit';
import type { TunnelStyle } from './tunnel';
import { gridUv } from './vehicle-coach';
import { cachedTexture, makeHandle, shadowed, type VehicleHandle } from './vehicle-kit';

const PINK = 0xf27ab1;
const ROSE = 0xe0468f;
const CREAM = 0xfbf1e4;
const PEARL = 0xfdf6f9;
const AQUA = 0x55c3b8;
const GOLD = 0xd9a94a;
const WHOLE: Point = [1, 1, 1];

const DREAM_SLIDE_TUNNEL: TunnelStyle = {
  wall: 0x6b1e4a,
  floor: 0x8a2a5e,
  stripe: 0xff6ec7,
  light: 0xffc2e6,
  train: false,
  room: 1,
};

const weather = (stave: number) => 0.94 + 0.06 * Math.sin(stave * 12.9);

function staves(profile: Profile, sides: number, colours: readonly number[], door = 0) {
  const positions: number[] = [];
  const tones: number[] = [];
  const index: number[] = [];
  const paint = colours.map((colour) => new THREE.Color(colour));
  const beside = (turn: number) => THREE.MathUtils.clamp(turn, DOORWAY.cut, Math.PI * 2 - DOORWAY.cut);
  for (let k = 0; k < sides; k++) {
    const { r, g, b } = paint[k % paint.length];
    const wear = weather(k);
    for (let i = 0; i < profile.length - 1; i++) {
      const low = profile[i + 1][1] <= door;
      const [from, to] = [k, k + 1].map((edge) => {
        const turn = (edge / sides) * Math.PI * 2;
        return low ? beside(turn) : turn;
      });
      if (to - from < 1e-6) continue;
      const base = positions.length / 3;
      for (const [radius, y] of [profile[i], profile[i + 1]]) {
        for (const turn of [from, to]) {
          positions.push(Math.sin(turn) * radius, y, Math.cos(turn) * radius);
          tones.push(r * wear, g * wear, b * wear);
        }
      }
      index.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
    }
  }
  const made = new THREE.BufferGeometry();
  made.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  made.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3));
  made.setIndex(index);
  made.computeVertexNormals();
  return made;
}

const TROUGH: readonly { from: readonly [number, number]; to: readonly [number, number]; colour: number }[] = [
  { from: [-0.26, 0.17], to: [-0.23, 0], colour: CREAM },
  { from: [-0.23, 0], to: [-0.17, 0], colour: ROSE },
  { from: [-0.17, 0], to: [-0.055, 0], colour: PEARL },
  { from: [-0.055, 0], to: [0.055, 0], colour: 0xffa3cd },
  { from: [0.055, 0], to: [0.17, 0], colour: PEARL },
  { from: [0.17, 0], to: [0.23, 0], colour: ROSE },
  { from: [0.23, 0], to: [0.27, 0.25], colour: CREAM },
  { from: [0.27, 0.25], to: [0.33, 0.25], colour: ROSE },
  { from: [0.33, 0.25], to: [0.31, -0.09], colour: AQUA },
  { from: [0.31, -0.09], to: [-0.28, -0.09], colour: 0x3d948c },
];

function trough(steps: number) {
  const positions: number[] = [];
  const tones: number[] = [];
  const index: number[] = [];
  for (const { from, to, colour } of TROUGH) {
    const { r, g, b } = new THREE.Color(colour);
    const base = positions.length / 3;
    for (let i = 0; i <= steps; i++) {
      const { at, out } = course(i / steps);
      const board = 0.95 + 0.05 * Math.sin(i * 2.1);
      for (const [o, y] of [from, to]) {
        positions.push(at.x + out.x * o, at.y + y, at.z + out.z * o);
        tones.push(r * board, g * board, b * board);
      }
      if (i < steps)
        index.push(
          base + i * 2,
          base + i * 2 + 2,
          base + i * 2 + 1,
          base + i * 2 + 1,
          base + i * 2 + 2,
          base + i * 2 + 3
        );
    }
  }
  const made = new THREE.BufferGeometry();
  made.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  made.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3));
  made.setIndex(index);
  made.computeVertexNormals();
  return made;
}

function heart(size: number) {
  const shape = new THREE.Shape();
  shape.moveTo(0, -size * 0.9);
  shape.bezierCurveTo(-size * 1.2, -size * 0.1, -size * 0.9, size * 0.9, 0, size * 0.35);
  shape.bezierCurveTo(size * 0.9, size * 0.9, size * 1.2, -size * 0.1, 0, -size * 0.9);
  return new THREE.ExtrudeGeometry(shape, {
    depth: 0.1,
    bevelEnabled: true,
    bevelSize: 0.03,
    bevelThickness: 0.03,
    curveSegments: 10,
  });
}

function own(
  kit: StreetKit,
  geometry: THREE.BufferGeometry,
  layer: 'solid' | 'glow',
  colour: number,
  at: Point,
  size = WHOLE,
  tilt?: Point
) {
  kit.shape(geometry, layer, colour, at, size, tilt);
  geometry.dispose();
}

function doorway(half: number, spring: number) {
  const shape = new THREE.Shape();
  shape.moveTo(-half, 0);
  shape.lineTo(half, 0);
  shape.lineTo(half, spring);
  shape.absarc(0, spring, half, 0, Math.PI, false);
  return shape;
}

function doorArch(half: number, spring: number, rim: number, depth: number, curve: number) {
  const frame = new THREE.Shape();
  frame.moveTo(-half - rim, 0);
  frame.lineTo(-half - rim, spring);
  frame.absarc(0, spring, half + rim, Math.PI, 0, true);
  frame.lineTo(half + rim, 0);
  frame.lineTo(half, 0);
  frame.lineTo(half, spring);
  frame.absarc(0, spring, half, 0, Math.PI, false);
  frame.lineTo(-half, 0);
  return new THREE.ExtrudeGeometry(frame, { depth, bevelEnabled: false, curveSegments: curve });
}

function overTheDoor(kit: StreetKit, sides: number, colours: readonly number[]) {
  const wide = (Math.PI * 2) / sides;
  const bits = kit.fine ? 3 : 2;
  const spot = (turn: number, y: number) => new THREE.Vector3(Math.sin(turn) * girth(y), y, Math.cos(turn) * girth(y));
  for (let k = -Math.ceil(DOORWAY.cut / wide); k * wide < DOORWAY.cut; k++) {
    const [from, to] = [Math.max(k * wide, -DOORWAY.cut), Math.min((k + 1) * wide, DOORWAY.cut)];
    const edge = (y: number, i: number) => spot(from, y).lerp(spot(to, y), i / bits);
    const corners = Array.from({ length: bits + 1 }, (_, i) => {
      const low = overDoor(edge(2, i).x);
      return [edge(low, i), edge(DOORWAY.top, i)];
    });
    const panel = new THREE.BufferGeometry().setFromPoints(
      corners.slice(1).flatMap(([low, high], i) => [corners[i][0], low, corners[i][1], low, high, corners[i][1]])
    );
    panel.computeVertexNormals();
    const stave = (k + sides) % sides;
    const colour = new THREE.Color(colours[stave % colours.length]).multiplyScalar(weather(stave));
    kit.shape(panel, 'solid', colour, [0, 0, TOWER.z], WHOLE);
    panel.dispose();
  }
}

function tower(kit: StreetKit) {
  const { fine } = kit;
  const sides = fine ? 32 : 16;
  const { z, foot, head, top } = TOWER;
  const boards = fine ? [PINK, PINK, CREAM, CREAM] : [PINK, CREAM];
  own(
    kit,
    staves(
      [
        [foot, 0],
        [girth(DOORWAY.top), DOORWAY.top],
        [head, top],
      ],
      sides,
      boards,
      DOORWAY.top
    ),
    'solid',
    0xffffff,
    [0, 0, z]
  );
  own(
    kit,
    staves(
      [
        [0.02, top + 0.06],
        [1.2, top + 0.06],
        [1.24, top],
        [1.2, top - 0.06],
        [head, top - 0.2],
      ],
      sides,
      [PEARL]
    ),
    'solid',
    0xffffff,
    [0, 0, z]
  );
  const cabin = top + 0.06;
  own(
    kit,
    staves(
      [
        [0.7, cabin],
        [0.7, cabin + 1.45],
      ],
      sides,
      fine ? [AQUA, AQUA, CREAM, CREAM] : [AQUA, CREAM]
    ),
    'solid',
    0xffffff,
    [0, 0, z]
  );
  own(
    kit,
    staves(
      [
        [1.18, cabin + 1.32],
        [1.2, cabin + 1.4],
        [0.86, cabin + 1.78],
        [0.46, cabin + 2.35],
        [0.17, cabin + 2.95],
        [0.02, cabin + 3.3],
      ],
      sides,
      fine ? [ROSE, ROSE, CREAM, CREAM] : [ROSE, CREAM]
    ),
    'solid',
    0xffffff,
    [0, 0, z]
  );
  kit.ball('solid', GOLD, [0, cabin + 3.34, z], [0.09, 0.09, 0.09]);
  kit.rod('solid', CREAM, [0, cabin + 3.3, z], [0, cabin + 4.05, z], 0.018);
  own(kit, new THREE.CircleGeometry(0.24, 3).scale(1.5, 0.7, 1), 'solid', ROSE, [0.2, cabin + 3.85, z]);

  const rail = cabin + 0.86;
  const posts = fine ? 22 : 8;
  const spot = (i: number, y: number): Point => {
    const turn = 0.75 + (i / posts) * 5.35;
    return [Math.cos(turn) * 1.14, y, z + Math.sin(turn) * 1.14];
  };
  for (let i = 0; i <= posts; i++) {
    kit.rod('solid', CREAM, spot(i, cabin), spot(i, rail), 0.02);
    if (i < posts) kit.rod('solid', ROSE, spot(i, rail), spot(i + 1, rail), 0.032);
  }
  overTheDoor(kit, sides, boards);
  const { half, spring, rim, front, back } = DOORWAY;
  own(kit, doorArch(half, spring, rim, front - back, fine ? 14 : 5), 'solid', PEARL, [0, BOARDS, back]);
  const { out } = course(0);
  kit.at(0.68 * out.x, cabin, z, Math.PI / 2, () => {
    own(kit, doorArch(0.3, 0.68, 0.06, 0.08, fine ? 9 : 4), 'solid', PEARL, [0, 0, -0.02]);
    for (const [i, colour] of [0x4a1533, 0xd84c93].entries())
      own(kit, new THREE.ShapeGeometry(doorway(0.3 - i * 0.1, 0.68 - i * 0.18), fine ? 9 : 4), 'solid', colour, [
        0,
        0,
        0.03 + i * 0.005,
      ]);
  });
  if (!fine) return;
  for (const y of [2.42, 4.1]) {
    own(kit, new THREE.TorusGeometry(girth(y) + 0.01, 0.035, 6, 40).rotateX(Math.PI / 2), 'solid', PEARL, [0, y, z]);
  }
  const hoop = new THREE.TorusGeometry(girth(0.3) + 0.01, 0.035, 6, 36, Math.PI * 2 - 2 * DOORWAY.cut);
  own(kit, hoop.rotateX(Math.PI / 2).rotateY(-DOORWAY.cut - Math.PI / 2), 'solid', PEARL, [0, 0.3, z]);
  for (let i = 0; i <= 18; i++) {
    const [turn, reach] = [((i - 4) / 10) * Math.PI, half + rim / 2];
    const down = i < 4 ? (4 - i) / 4 : i > 14 ? (i - 14) / 4 : 0;
    const x = down ? (i < 4 ? reach : -reach) : Math.cos(turn) * reach;
    const y = BOARDS + spring + (down ? -down * 1.45 : Math.sin(turn) * reach);
    kit.shape(BULB, 'glow', 0xffffff, [x, y, front + 0.012], [0.028, 0.028, 0.028]);
  }
  for (let i = 0; i < 16; i++) {
    const turn = (i / 16) * Math.PI * 2;
    own(
      kit,
      new THREE.CircleGeometry(0.225, 10, Math.PI, Math.PI).scale(1, 0.85, 1),
      'solid',
      i % 2 ? CREAM : ROSE,
      [Math.sin(turn) * 1.18, cabin + 1.33, z + Math.cos(turn) * 1.18],
      WHOLE,
      [0, turn, 0]
    );
  }
  for (let i = 0; i < 6; i++) {
    const turn = (i / 6) * Math.PI * 2 + 0.3;
    kit.at(Math.sin(turn) * 0.7, cabin + 0.42, z + Math.cos(turn) * 0.7, turn, () => {
      own(kit, doorArch(0.13, 0.42, 0.035, 0.03, 8), 'solid', PEARL, [0, 0, -0.01]);
      kit.slab('solid', 0x39566b, [0, 0.27, 0.002], [0.26, 0.54, 0.01]);
    });
  }
}

function slide(kit: StreetKit) {
  const { fine } = kit;
  own(kit, trough(fine ? 170 : 50), 'solid', 0xffffff, [0, 0, 0]);
  const { x, y, z } = course(0).at;
  kit.slab('solid', PEARL, [x - 0.02, y - 0.02, z - 0.26], [0.72, 0.06, 0.5]);
  kit.slab('solid', PEARL, [x - 0.33, y + 0.16, z - 0.26], [0.1, 0.36, 0.5]);
  kit.rod('solid', CREAM, [x + 0.28, y - 0.04, z - 0.4], [0.8, y - 0.95, z - 0.2], 0.035);
  if (!fine) return;
  const rail: Point[] = [
    [x - 0.3, y + 0.62, z - 0.48],
    [x + 0.32, y + 0.62, z - 0.48],
    [x + 0.32, y + 0.62, z - 0.04],
  ];
  for (const [i, corner] of rail.entries()) {
    kit.rod('solid', CREAM, [corner[0], y, corner[2]], corner, 0.02);
    if (i) kit.rod('solid', ROSE, rail[i - 1], corner, 0.03);
  }
  for (let i = 1; i < 38; i++) {
    const { at, out } = course((i / 38) * 0.93);
    const overDoor = out.z > 0.7 && at.y < 3;
    if (i % 2 || overDoor) continue;
    const wall = girth(at.y - 0.42);
    kit.rod(
      'solid',
      CREAM,
      [out.x * wall, at.y - 0.42, TOWER.z + out.z * wall],
      [at.x + out.x * 0.2, at.y - 0.1, at.z + out.z * 0.2],
      0.026
    );
  }
  for (let i = 0; i <= 54; i++) {
    const { at, out } = course(i / 54);
    kit.ball('glow', 0xffffff, [at.x + out.x * 0.335, at.y + 0.2, at.z + out.z * 0.335], [0.032, 0.032, 0.032]);
  }
}

function yard(kit: StreetKit) {
  const { fine } = kit;
  const boards = fine ? 26 : 1;
  const within = 0.015;
  for (let i = 0; i < boards; i++) {
    const deep = (DEEP + 0.3 - within) / boards;
    const wear = 0.9 + 0.16 * Math.abs(Math.sin(i * 7.7));
    kit.box(
      'solid',
      new THREE.Color(0xd8b48e).multiplyScalar(wear),
      [0, 0, 0.3 - (i + 0.5) * deep],
      [WIDE - within * 2, BOARDS, deep - (fine ? 0.012 : 0)]
    );
  }
  kit.box('solid', ROSE, [MAT.x, BOARDS, MAT.z], [MAT.wide, MAT.top - BOARDS, MAT.deep]);
  for (const x of [-POSTS.x, POSTS.x]) {
    kit.rod('solid', AQUA, [x, BOARDS, POSTS.z], [x, 3.55, POSTS.z], 0.06);
    kit.ball('solid', GOLD, [x, 3.62, POSTS.z], [0.1, 0.1, 0.1]);
  }
  kit.box('solid', PEARL, [0, 2.84, -0.12], [2.34, 0.52, 0.09]);
  kit.rod('solid', GOLD, [0, 3.34, -0.12], [0, 3.62, -0.12], 0.03);
  if (!fine) return;
  for (const y of [2.82, 3.34]) kit.box('solid', AQUA, [0, y, -0.12], [2.42, 0.05, 0.13]);
  for (let i = 0; i <= 16; i++) kit.ball('glow', 0xffffff, [-1.12 + i * 0.14, 3.43, -0.1], [0.03, 0.03, 0.03]);
  for (const [x, z] of [
    [-WIDE / 2 + 0.17, -0.15],
    [WIDE / 2 - 0.17, -0.15],
    [-WIDE / 2 + 0.17, -DEEP + 0.17],
    [WIDE / 2 - 0.17, -DEEP + 0.17],
  ]) {
    kit.box('solid', PEARL, [x, YARD_WALL.high + 0.12, z], [0.42, 0.1, 0.42]);
    kit.ball('solid', PEARL, [x, YARD_WALL.high + 0.42, z], [0.2, 0.2, 0.2]);
  }
}

function sign() {
  const map = cachedTexture('dream-slide-sign', () =>
    makeTextTexture('DREAM SLIDE', { width: 512, height: 112, bg: '#fdf6f9', fg: '#e0348c', fontPx: 70 })
  );
  return new THREE.MeshStandardMaterial({ map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.6 });
}

function paintedRoom(fine: boolean, paint: THREE.Material) {
  const kit = new StreetKit(fine);
  for (const [i, colour] of [0x4a1533, 0x8f2b63, 0xd84c93, 0xffd9ec].entries()) {
    const near = 1 - i * 0.23;
    const face = new THREE.ShapeGeometry(doorway(0.52 * near, DOORWAY.spring * (0.4 + 0.6 * near)), fine ? 12 : 5);
    own(kit, face, 'solid', colour, [0, BOARDS, -1.3 + i * 0.006]);
  }
  return new THREE.Mesh(kit.layer('solid').geometry(), paint);
}

export function createDreamSlide(targetNodeId: number, fine = true): VehicleHandle {
  const group = new THREE.Group();
  group.name = `dream-slide-${targetNodeId}`;

  const tiles = glazedMat(fine);
  tiles.color.setHex(0xffb3d9);
  const { high, thick } = YARD_WALL;
  const [side, back] = [WIDE / 2 - thick / 2, -DEEP + thick / 2];
  const walls = [
    new THREE.BoxGeometry(WIDE, high, thick).translate(0, high / 2, back),
    new THREE.BoxGeometry(thick, high, DEEP - thick).translate(-side, high / 2, back + DEEP / 2),
    new THREE.BoxGeometry(thick, high, DEEP - thick).translate(side, high / 2, back + DEEP / 2),
  ];
  for (const wall of walls) group.add(shadowed(new THREE.Mesh(gridUv(wall), tiles), true));

  const kit = new StreetKit(fine);
  for (const [x, z, wide, deep] of [
    [0, back, WIDE + 0.1, 0.46],
    [-side, -DEEP / 2 + 0.2, 0.46, DEEP - 0.4],
    [side, -DEEP / 2 + 0.2, 0.46, DEEP - 0.4],
  ]) {
    kit.box('solid', PEARL, [x, high, z], [wide, 0.12, deep]);
  }
  yard(kit);
  tower(kit);
  slide(kit);
  own(kit, heart(0.34), 'glow', 0xffffff, [0, 3.86, -0.16]);

  const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, side: THREE.DoubleSide });
  const bulbs = new THREE.MeshStandardMaterial({ color: 0x4a1830, emissive: 0xff9fd0, emissiveIntensity: 1.5 });
  for (const [layer, batch] of kit.layers) {
    group.add(shadowed(new THREE.Mesh(batch.geometry(), layer === 'glow' ? bulbs : paint), layer !== 'glow'));
  }
  const board = sign();
  const name = new THREE.Mesh(new THREE.PlaneGeometry(2.16, 0.42), board);
  name.position.set(0, 3.1, -0.07);
  group.add(name);
  markLamp(group, { colour: 0xff8ad0, intensity: 0.12, reach: 6, size: 0.9 }, { x: 0, y: 1.4, z: 0.2 });
  const { inside } = furnished(slideInterior, fine, paintedRoom(fine, paint));
  inside.add(slideMouth(fine));
  group.add(inside, slideYard(fine));

  // Must end at the boards: whoever is within it counts as inside.
  const hit = new THREE.Mesh(
    new THREE.BoxGeometry(WIDE + 0.4, 9.4, DEEP + 0.5).translate(0, 4.7, 0.05 - DEEP / 2),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hit.userData.vehicleRoot = group;
  group.add(hit);

  const handle = makeHandle(
    group,
    hit,
    'underground',
    targetNodeId,
    { tint: [tiles, paint], tintColor: 0xff8cc8, glow: [bulbs, board] },
    { rideOffsetY: 0.4, rideForwardLocal: new THREE.Vector3(0, 0, -1), tunnelStyle: DREAM_SLIDE_TUNNEL }
  );
  handle.entrance = SLIDE_ENTRANCE;
  handle.room = SLIDE_ROOM;
  handle.travel = slideRide(fine);
  return handle;
}
