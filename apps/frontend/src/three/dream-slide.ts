import * as THREE from 'three';
import { makeTextTexture } from './canvas-textures';
import { markLamp } from './lamp-light';
import type { Profile } from './lathe';
import { glazedMat, STATION_FOOTPRINT } from './station-house';
import { type Point, StreetKit } from './street-kit';
import type { TunnelStyle } from './tunnel';
import { gridUv } from './vehicle-coach';
import { cachedTexture, makeHandle, shadowed, type VehicleHandle } from './vehicle-kit';

const PINK = 0xf27ab1;
const ROSE = 0xe0468f;
const CREAM = 0xfbf1e4;
const PEARL = 0xfdf6f9;
const AQUA = 0x55c3b8;
const HONEY = 0xe8bd73;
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

const { width: W, depth: D } = STATION_FOOTPRINT;
const TOWER = { z: -2.4, foot: 1.26, head: 0.82, top: 6.1 };
const RUN = { turns: 2.5, from: 5.8, to: 0.46, out: 1.55, beside: 0.33 };
const WALL = 2.1;

const girth = (y: number) => THREE.MathUtils.lerp(TOWER.foot, TOWER.head, y / TOWER.top);

function staves(profile: Profile, sides: number, colours: readonly number[]) {
  const positions: number[] = [];
  const tones: number[] = [];
  const index: number[] = [];
  const paint = colours.map((colour) => new THREE.Color(colour));
  for (let k = 0; k < sides; k++) {
    const { r, g, b } = paint[k % paint.length];
    const wear = 0.94 + 0.06 * Math.sin(k * 12.9);
    for (let i = 0; i < profile.length - 1; i++) {
      const base = positions.length / 3;
      for (const [radius, y] of [profile[i], profile[i + 1]]) {
        for (const edge of [k, k + 1]) {
          const turn = (edge / sides) * Math.PI * 2;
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

function course(u: number) {
  const bend = 0.93;
  if (u < bend) {
    const share = u / bend;
    const turn = (share - 1) * RUN.turns * Math.PI * 2;
    const y = THREE.MathUtils.lerp(RUN.from, RUN.to, share);
    const reach = girth(y) + RUN.beside;
    const out = new THREE.Vector3(Math.cos(turn), 0, Math.sin(turn));
    return { at: new THREE.Vector3(out.x * reach, y, TOWER.z + out.z * reach), out };
  }
  const share = (u - bend) / (1 - bend);
  const reach = girth(RUN.to) + RUN.beside;
  const y = THREE.MathUtils.lerp(RUN.to, 0.2, 1 - (1 - share) ** 2);
  return { at: new THREE.Vector3(reach, y, TOWER.z + share * RUN.out), out: new THREE.Vector3(1, 0, 0) };
}

const TROUGH: readonly { from: readonly [number, number]; to: readonly [number, number]; colour: number }[] = [
  { from: [-0.26, 0.17], to: [-0.23, 0], colour: CREAM },
  { from: [-0.23, 0], to: [0.23, 0], colour: HONEY },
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
        [head, top],
      ],
      sides,
      boards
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
  own(kit, doorArch(0.5, 1.62, 0.13, 0.34, fine ? 14 : 5), 'solid', PEARL, [0, 0.1, z + foot - 0.16]);
  for (const [i, colour] of [0x4a1533, 0x8f2b63, 0xd84c93, null].entries()) {
    const near = 1 - i * 0.23;
    const face = new THREE.ShapeGeometry(doorway(0.5 * near, 1.62 * (0.4 + 0.6 * near)), fine ? 14 : 5);
    own(kit, face, colour === null ? 'glow' : 'solid', colour ?? 0xffffff, [0, 0.1, z + foot + i * 0.006]);
  }
  if (!fine) return;
  for (const y of [0.3, 2.2, 4.1]) {
    own(kit, new THREE.TorusGeometry(girth(y) + 0.01, 0.035, 6, 40).rotateX(Math.PI / 2), 'solid', PEARL, [0, y, z]);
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
  own(kit, trough(kit.fine ? 190 : 56), 'solid', 0xffffff, [0, 0, 0]);
  if (!kit.fine) return;
  for (let i = 2; i < 40; i++) {
    const { at, out } = course((i / 40) * 0.93);
    const overDoor = out.z > 0.7 && at.y < 3;
    if (i % 2 === 0 && !overDoor) {
      const wall = girth(at.y - 0.42);
      kit.rod(
        'solid',
        CREAM,
        [out.x * wall, at.y - 0.42, TOWER.z + out.z * wall],
        [at.x + out.x * 0.2, at.y - 0.1, at.z + out.z * 0.2],
        0.026
      );
    }
  }
  for (let i = 0; i <= 58; i++) {
    const { at, out } = course(i / 58);
    kit.ball('glow', 0xffffff, [at.x + out.x * 0.335, at.y + 0.2, at.z + out.z * 0.335], [0.032, 0.032, 0.032]);
  }
}

function yard(kit: StreetKit) {
  const { fine } = kit;
  const boards = fine ? 26 : 1;
  for (let i = 0; i < boards; i++) {
    const deep = (D + 0.3) / boards;
    const wear = 0.9 + 0.16 * Math.abs(Math.sin(i * 7.7));
    kit.box(
      'solid',
      new THREE.Color(0xd8b48e).multiplyScalar(wear),
      [0, 0, 0.3 - (i + 0.5) * deep],
      [W, 0.1, deep - (fine ? 0.012 : 0)]
    );
  }
  kit.box('solid', ROSE, [girth(RUN.to) + RUN.beside, 0.1, TOWER.z + RUN.out + 0.48], [0.84, 0.13, 0.94]);
  for (const x of [-1.02, 1.02]) {
    kit.rod('solid', AQUA, [x, 0.1, -0.12], [x, 3.55, -0.12], 0.06);
    kit.ball('solid', GOLD, [x, 3.62, -0.12], [0.1, 0.1, 0.1]);
  }
  kit.box('solid', PEARL, [0, 2.84, -0.12], [2.34, 0.52, 0.09]);
  kit.rod('solid', GOLD, [0, 3.34, -0.12], [0, 3.62, -0.12], 0.03);
  if (!fine) return;
  for (const y of [2.82, 3.34]) kit.box('solid', AQUA, [0, y, -0.12], [2.42, 0.05, 0.13]);
  for (let i = 0; i < 4; i++)
    kit.box('solid', i % 2 ? 0xc79a66 : 0xb98755, [-1.75, 0.1 + i * 0.05, -1 + (i % 2) * 0.02], [0.5, 0.045, 0.75]);
  for (let i = 0; i <= 16; i++) kit.ball('glow', 0xffffff, [-1.12 + i * 0.14, 3.43, -0.1], [0.03, 0.03, 0.03]);
  for (const [x, z] of [
    [-W / 2 + 0.17, -0.15],
    [W / 2 - 0.17, -0.15],
    [-W / 2 + 0.17, -D + 0.17],
    [W / 2 - 0.17, -D + 0.17],
  ]) {
    kit.box('solid', PEARL, [x, WALL + 0.12, z], [0.42, 0.1, 0.42]);
    kit.ball('solid', PEARL, [x, WALL + 0.42, z], [0.2, 0.2, 0.2]);
  }
}

function sign() {
  const map = cachedTexture('dream-slide-sign', () =>
    makeTextTexture('DREAM SLIDE', { width: 512, height: 112, bg: '#fdf6f9', fg: '#e0348c', fontPx: 70 })
  );
  return new THREE.MeshStandardMaterial({ map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.6 });
}

export function createDreamSlide(targetNodeId: number, fine = true): VehicleHandle {
  const group = new THREE.Group();
  group.name = `dream-slide-${targetNodeId}`;

  const tiles = glazedMat(fine);
  tiles.color.setHex(0xffb3d9);
  const walls = [
    new THREE.BoxGeometry(W, WALL, 0.34).translate(0, WALL / 2, -D + 0.17),
    new THREE.BoxGeometry(0.34, WALL, D - 0.34).translate(-W / 2 + 0.17, WALL / 2, -D / 2 + 0.17),
    new THREE.BoxGeometry(0.34, WALL, D - 0.34).translate(W / 2 - 0.17, WALL / 2, -D / 2 + 0.17),
  ];
  for (const wall of walls) group.add(shadowed(new THREE.Mesh(gridUv(wall), tiles), true));

  const kit = new StreetKit(fine);
  for (const [x, z, wide, deep] of [
    [0, -D + 0.17, W + 0.1, 0.46],
    [-W / 2 + 0.17, -D / 2 + 0.2, 0.46, D - 0.4],
    [W / 2 - 0.17, -D / 2 + 0.2, 0.46, D - 0.4],
  ]) {
    kit.box('solid', PEARL, [x, WALL, z], [wide, 0.12, deep]);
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

  const hit = new THREE.Mesh(
    new THREE.BoxGeometry(W + 0.4, 9.4, D + 1.6),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hit.position.set(0, 4.7, -D / 2 + 0.6);
  hit.userData.vehicleRoot = group;
  group.add(hit);

  return makeHandle(
    group,
    hit,
    'underground',
    targetNodeId,
    { tint: [tiles, paint], tintColor: 0xff8cc8, glow: [bulbs, board] },
    { rideOffsetY: 0.4, rideForwardLocal: new THREE.Vector3(0, 0, -1), tunnelStyle: DREAM_SLIDE_TUNNEL }
  );
}
