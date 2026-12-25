import * as THREE from 'three';
import { paradeHorse } from './panem-chariot-horse';
import { type Streamer, streamers } from './panem-chariot-streamers';
import { mount, type ShowKit, showPaints, showpiece, whileDrawn } from './panem-vehicles';
import type { Point } from './street-kit';
import { type Chassis, hitBox } from './vehicle-assembly';
import { partsMat, swatch } from './vehicle-atlas';
import { eveningLamp, makeHandle, type VehicleHandle } from './vehicle-kit';

const LACQUER = 0x0f6b66;
const LINING = 0xf1e2c4;
const COPPER = 0xd98a52;
const GOLD = 0xe2b04c;
const SAFFRON = 0xf0a32e;
const CORAL = 0xe2603f;
const WALNUT = 0x5b3521;

export const CAR = { z: -1.12, floor: 0.6, half: 0.58, deep: 0.62 };
const WHEEL = { x: 0.82, y: 0.62, radius: 0.62 };
export const REACH = 2.2;
const FLUTES = 9;
export const HORSES = [
  { x: 0.5, z: 1.14, prancing: false, phase: 0.2 },
  { x: -0.5, z: 1.2, prancing: true, phase: 0.75 },
];

/** `turn` is 0 at the front; `up` runs from 0 on the floor to 1 on the rim. */
export function shell(turn: number, up: number, inset = 0): Point {
  const flute = Math.abs(Math.cos((turn / REACH) * FLUTES * (Math.PI / 2)));
  const side = Math.abs(turn) / REACH;
  const tall = 0.98 - 0.5 * side * side + 0.09 * flute;
  const flare = 0.86 + 0.2 * up ** 1.4 + 0.035 * flute * up - inset;
  return [
    Math.sin(turn) * CAR.half * flare,
    CAR.floor + tall * up,
    CAR.z + Math.cos(turn) * CAR.deep * flare + 0.1 * up * up * Math.cos(turn),
  ];
}

export function shellWall(fine: boolean, inset: number) {
  const [around, high] = fine ? (inset ? [36, 2] : [54, 5]) : [27, 3];
  const position: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= around; i++) {
    for (let j = 0; j <= high; j++) position.push(...shell(-REACH + (i / around) * REACH * 2, j / high, inset));
    if (i === around) break;
    for (let j = 0; j < high; j++) {
      const a = i * (high + 1) + j;
      index.push(a, a + high + 1, a + 1, a + 1, a + high + 1, a + high + 2);
    }
  }
  const wall = new THREE.BufferGeometry();
  wall.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  wall.setIndex(index);
  wall.computeVertexNormals();
  return wall;
}

function sunWheel(kit: ShowKit, side: 1 | -1) {
  const { fine } = kit;
  const { x, y, radius } = WHEEL;
  const at: Point = [side * x, y, CAR.z];
  const upright: Point = [0, Math.PI / 2, 0];
  kit.hoop('metal', COPPER, radius - 0.035, 0.035, at, upright);
  kit.hoop('lacquer', LINING, radius - 0.095, 0.03, at, upright);
  const rays = fine ? 14 : 8;
  for (let i = 0; i < rays; i++) {
    const turn = (i / rays) * Math.PI * 2;
    const long = i % 2 ? 0.27 : 0.4;
    const ray = new THREE.ConeGeometry(0.052, long, fine ? 6 : 4).translate(0, 0.12 + long / 2, 0).scale(1, 1, 0.45);
    kit.put(i % 2 ? 'lacquer' : 'metal', i % 2 ? CORAL : GOLD, ray.rotateZ(turn).rotateY(Math.PI / 2), at);
    if (i % 2 === 0) {
      const tip = (r: number): Point => [at[0], y + Math.cos(turn) * r, CAR.z - Math.sin(turn) * r];
      kit.rod('metal', COPPER, tip(0.1), tip(radius - 0.08), 0.014);
    }
  }
  const hub = new THREE.CylinderGeometry(0.1, 0.13, 0.16, fine ? 18 : 8).rotateZ(Math.PI / 2);
  kit.put('metal', GOLD, hub, at);
  kit.ball('metal', COPPER, [at[0] + side * 0.09, y, CAR.z], [0.06, 0.07, 0.07]);
}

function car(kit: ShowKit) {
  const { fine } = kit;
  kit.put('lacquer', LACQUER, shellWall(fine, 0));
  kit.put('satin', LINING, shellWall(fine, 0.05));
  const rimSteps = fine ? 45 : 18;
  const rim = Array.from({ length: rimSteps + 1 }, (_, i) => shell(-REACH + (i / rimSteps) * REACH * 2, 1.01, 0.02));
  kit.tube('metal', GOLD, rim, 0.026);
  for (let i = 0; i <= FLUTES; i++) {
    const turn = -REACH + (i / FLUTES) * REACH * 2;
    const rib = [0.02, 0.35, 0.7, 1.02].map((up) => shell(turn, up, -0.012));
    kit.tube('metal', COPPER, rib, i === 0 || i === FLUTES ? 0.03 : 0.017);
    if (fine) kit.ball('metal', GOLD, shell(turn, 1.05, 0.02), 0.036);
  }
  for (const up of fine ? [0.03, 0.2] : [0.03]) {
    const hem = Array.from({ length: 19 }, (_, i) => shell(-REACH + (i / 18) * REACH * 2, up, -0.016));
    kit.tube('metal', GOLD, hem, 0.016);
  }

  kit.box('satin', WALNUT, [1.02, 0.07, 1.06], [0, CAR.floor, CAR.z - 0.04]);
  kit.box('satin', CORAL, [0.62, 0.02, 1.0], [0, CAR.floor + 0.045, CAR.z - 0.08]);
  kit.box('satin', WALNUT, [0.7, 0.05, 0.24], [0, 0.34, CAR.z - 0.66]);
  kit.box('satin', CORAL, [0.5, 0.016, 0.24], [0, 0.372, CAR.z - 0.66]);
  for (const side of [1, -1] as const) {
    kit.rod('metal', COPPER, [side * 0.3, 0.34, CAR.z - 0.66], [side * 0.3, CAR.floor, CAR.z - 0.5], 0.018);
    sunWheel(kit, side);
    const [x, , z] = shell(side * REACH, 0.5);
    kit.tube(
      'metal',
      GOLD,
      [
        [x, CAR.floor + 0.02, z],
        [x * 1.04, 1.4, z - 0.05],
        [x * 1.0, 2.0, z - 0.02],
        [x * 0.86, 2.36, z + 0.12],
      ],
      0.02
    );
    kit.ball('metal', COPPER, [x * 0.86, 2.4, z + 0.13], 0.05);
    const [lx, ly, lz] = shell(side * 1.25, 0.78, -0.12);
    kit.rod('metal', COPPER, shell(side * 1.25, 0.6), [lx, ly - 0.09, lz], 0.014);
    kit.box('metal', GOLD, [0.12, 0.03, 0.12], [lx, ly - 0.08, lz]);
    kit.box('glow', 0xffffff, [0.085, 0.13, 0.085], [lx, ly, lz]);
    kit.put('metal', GOLD, new THREE.ConeGeometry(0.095, 0.09, 4).rotateY(Math.PI / 4), [lx, ly + 0.11, lz]);
  }
  kit.rod('metal', COPPER, [-WHEEL.x, WHEEL.y, CAR.z], [WHEEL.x, WHEEL.y, CAR.z], 0.036);
  kit.tube(
    'satin',
    WALNUT,
    [
      [0, 0.56, CAR.z + 0.4],
      [0, 0.62, -0.1],
      [0, 0.86, 0.9],
      [0, 1.02, 1.62],
    ],
    0.036
  );
  kit.tube(
    'metal',
    COPPER,
    [
      [-0.62, 1.1, 1.66],
      [-0.3, 1.24, 1.66],
      [0, 1.06, 1.64],
      [0.3, 1.24, 1.66],
      [0.62, 1.1, 1.66],
    ],
    0.03
  );
  kit.ball('metal', GOLD, [0, 1.09, 1.68], 0.07);
  for (const { x, z } of HORSES) {
    for (const side of [-1, 1]) {
      kit.tube(
        'lacquer',
        0x3a2219,
        [
          [x + side * 0.07, 1.46, z + 0.98],
          [x + side * 0.15, 1.42, z + 0.42],
          [x * 0.6 + side * 0.1, 1.44, z - 0.7],
          [x * 0.4 + side * 0.05, 1.58, CAR.z + 0.7],
        ],
        0.009
      );
      if (fine) kit.rod('lacquer', 0x3a2219, [x + side * 0.27, 1.05, z + 0.4], [x * 0.9, 0.66, CAR.z + 0.64], 0.013);
    }
  }
}

const SILKS: readonly Streamer[] = [
  { from: [-0.4, 2.36, -1.46], long: 1.0, wide: 0.24, colour: SAFFRON },
  { from: [0.4, 2.36, -1.46], long: 1.05, wide: 0.24, colour: CORAL },
  { from: [-0.44, 2.05, -1.52], long: 0.86, wide: 0.18, colour: 0x2a9d8f },
  { from: [0.44, 2.05, -1.52], long: 0.82, wide: 0.18, colour: LINING },
  { from: [-0.48, 1.72, -1.54], long: 0.74, wide: 0.16, colour: CORAL },
  { from: [0.48, 1.72, -1.54], long: 0.76, wide: 0.16, colour: SAFFRON },
];

const CHASSIS: Chassis = {
  width: 1.7,
  length: 4.4,
  wheels: [
    { x: WHEEL.x, z: CAR.z },
    { x: -WHEEL.x, z: CAR.z },
    ...HORSES.map(({ x, z }) => ({ x, z: z + 0.3 })),
    ...HORSES.map(({ x, z }) => ({ x, z: z - 0.45 })),
  ],
  tail: { y: 0.6, z: -1.9 },
  plate: { place: new THREE.Matrix4().makeRotationY(Math.PI).setPosition(0, 0.5, CAR.z - 0.6), height: 0.12 },
};

/** The Sunwheel: a parade chariot. The players' seat is the driver's. */
export function createSunwheel(targetNodeId: number, fine = true): VehicleHandle {
  const group = new THREE.Group();
  group.name = `sunwheel-${targetNodeId}`;
  const paints = showPaints(0xffb458);
  mount(group, showpiece('sunwheel', fine, car), paints);

  const board = new THREE.Mesh(swatch(new THREE.BoxGeometry(0.66, 0.15, 0.02), 'gloss'), partsMat(fine));
  board.name = 'parts';
  board.position.set(0, 0.5, CAR.z - 0.588);
  group.add(board);

  const team = HORSES.map(({ x, z, prancing, phase }) => {
    const horse = paradeHorse(fine, paints, prancing, phase + (targetNodeId % 5) * 0.13);
    horse.group.position.set(x, 0.02, z);
    group.add(horse.group);
    return horse;
  });
  const silk = streamers(SILKS, fine);
  group.add(silk.mesh);
  whileDrawn(silk.mesh, (seconds) => {
    silk.blow(seconds + (targetNodeId % 7));
    for (const horse of team) horse.move(seconds + (targetNodeId % 11));
  });
  eveningLamp(group, { colour: 0xffb458, intensity: 0.07, reach: 4, size: 0.5 }, { x: 0, y: 1.3, z: CAR.z + 0.3 });

  const handle = makeHandle(
    group,
    hitBox(group, [2.4, 2.4, 4.8], 1.2),
    'taxi',
    targetNodeId,
    { tint: [paints.lacquer], tintColor: 0xffb458, glow: [paints.glow] },
    { rideOffsetY: 1.6, rideForwardLocal: new THREE.Vector3(0, 0, 1) }
  );
  handle.chassis = CHASSIS;
  return handle;
}
