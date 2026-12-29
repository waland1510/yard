import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { GUESTS } from './capitol/room-guests';
import { paradePrints } from './capitol/room-parade-prints';
import { fittings, paradeSigns, SUNWHEEL_ENTRANCE, SUNWHEEL_ROOM } from './capitol/room-sunwheel';
import {
  CAR,
  FLOOR,
  FLUTES,
  HINGE,
  HORSES,
  PERCH,
  REACH,
  STEPS,
  shell,
  shellWall,
  WHEEL,
} from './capitol/room-sunwheel-plan';
import { CloseUp } from './close-up';
import { createGait } from './panem-chariot-gait';
import { paradeHorse, TERRET, trotting } from './panem-chariot-horse';
import { type Streamer, streamers } from './panem-chariot-streamers';
import { mount, prefersStillness, type ShowKit, showPaints, showpiece, whileDrawn } from './panem-vehicles';
import { litPrints } from './print-book';
import { type StillPose, seated, stillFigure } from './still-figure';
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
const CRIMSON = 0xa92c3a;
const WALNUT = 0x5b3521;
const LEATHER = 0x3a2219;

const SIDES = [1, -1] as const;
const QUARTER = Math.PI / 2;
const TURF = 0.02;

function sunWheels(kit: ShowKit) {
  const { fine } = kit;
  const { x, radius } = WHEEL;
  const tyre = (colour: number, finish: 'metal' | 'lacquer', r: number, thick: number, at: Point) =>
    kit.put(finish, colour, new THREE.TorusGeometry(r, thick, fine ? 5 : 3, fine ? 32 : 18), at, [0, QUARTER, 0]);
  for (const side of SIDES) {
    const at: Point = [side * x, 0, 0];
    tyre(COPPER, 'metal', radius - 0.035, 0.035, at);
    tyre(LINING, 'lacquer', radius - 0.095, 0.03, at);
    const rays = fine ? 14 : 8;
    for (let i = 0; i < rays; i++) {
      const turn = (i / rays) * Math.PI * 2;
      const long = i % 2 ? 0.27 : 0.4;
      const ray = new THREE.ConeGeometry(0.052, long, fine ? 6 : 4).translate(0, 0.12 + long / 2, 0).scale(1, 1, 0.45);
      kit.put(i % 2 ? 'lacquer' : 'metal', i % 2 ? CORAL : GOLD, ray.rotateZ(turn).rotateY(QUARTER), at);
      if (i % 2) continue;
      const tip = (r: number): Point => [at[0], Math.cos(turn) * r, -Math.sin(turn) * r];
      kit.rod('metal', COPPER, tip(0.1), tip(radius - 0.08), 0.014);
    }
    kit.put('metal', GOLD, new THREE.CylinderGeometry(0.1, 0.13, 0.16, fine ? 18 : 8).rotateZ(QUARTER), at);
    kit.ball('metal', COPPER, [at[0] + side * 0.09, 0, 0], [0.06, 0.07, 0.07]);
    kit.rod('metal', COPPER, [side * 0.49, 0, 0], at, 0.036);
  }
}

const DRIVING: StillPose = seated(PERCH.seat - PERCH.feet, {
  lean: 0.04,
  nod: 0.05,
  glance: 0.2,
  hands: [
    [0.13, 0.86, 0.36],
    [-0.13, 0.86, 0.36],
  ],
});

function perch(kit: ShowKit) {
  const { seat, z, feet } = PERCH;
  kit.box('satin', CRIMSON, [0.44, 0.09, 0.34], [0, seat - 0.045, z], undefined, 0.035);
  kit.box('satin', WALNUT, [0.4, 0.04, 0.3], [0, seat - 0.105, z], undefined, 0);
  for (const side of SIDES) {
    kit.tube(
      'metal',
      COPPER,
      [
        [side * 0.17, 0.68, CAR.z + 0.55],
        [side * 0.19, 0.66, z - 0.1],
        [side * 0.15, seat - 0.12, z],
      ],
      0.02
    );
    kit.rod('metal', COPPER, [side * 0.19, 0.66, z - 0.08], [side * 0.14, feet - 0.02, z + 0.44], 0.014);
    kit.box('satin', WALNUT, [0.14, 0.03, 0.22], [side * 0.125, feet - 0.015, z + 0.43], [-0.2, 0, 0], 0);
  }
}

function reins(kit: ShowKit) {
  for (const { x, z } of HORSES) {
    const hand: Point = [Math.sign(x) * 0.13, PERCH.feet + 0.88, PERCH.z + 0.42];
    for (const side of SIDES) {
      const [tx, ty, tz] = TERRET;
      kit.rod('lacquer', LEATHER, hand, [x + side * tx, ty + TURF, z + tz], 0.007);
      if (kit.fine) kit.rod('lacquer', LEATHER, [x + side * 0.27, 1.05, z + 0.4], [x * 0.9, 0.66, CAR.z + 0.64], 0.013);
    }
  }
}

function steps(kit: ShowKit) {
  for (const { y, z0, z1 } of STEPS) {
    const middle = (z0 + z1) / 2;
    kit.box('satin', WALNUT, [0.7, 0.05, z1 - z0], [0, y - 0.033, middle]);
    kit.box('satin', CORAL, [0.52, 0.016, z1 - z0 - 0.03], [0, y - 0.008, middle], undefined, 0);
  }
  for (const side of SIDES)
    kit.rod('metal', COPPER, [side * 0.36, CAR.floor, -1.62], [side * 0.36, 0.13, STEPS[1].z0 + 0.02], 0.022);
}

function car(kit: ShowKit) {
  const { fine } = kit;
  kit.put('lacquer', LACQUER, shellWall(fine, 0));
  kit.put('satin', fine ? LINING : CRIMSON, shellWall(fine, 0.05));
  const round = (count: number, up: number, inset: number) =>
    Array.from({ length: count + 1 }, (_, i) => shell(-REACH + (i / count) * REACH * 2, up, inset));
  kit.tube('metal', GOLD, round(fine ? 45 : 18, 1.01, 0.02), 0.026);
  for (let i = 0; i <= FLUTES; i++) {
    const turn = -REACH + (i / FLUTES) * REACH * 2;
    const rib = [0.02, 0.5, 1.02].map((up) => shell(turn, up, -0.012));
    kit.tube('metal', COPPER, rib, i === 0 || i === FLUTES ? 0.03 : 0.017);
    if (fine) kit.ball('metal', GOLD, shell(turn, 1.05, 0.02), 0.036);
  }
  for (const up of fine ? [0.03, 0.2] : [0.03]) kit.tube('metal', GOLD, round(14, up, -0.016), 0.016);

  kit.box('satin', WALNUT, [1.02, 0.07, 1.06], [0, CAR.floor, CAR.z - 0.04]);
  kit.box('satin', CORAL, [0.62, 0.02, 1.0], [0, FLOOR - 0.01, CAR.z - 0.08], undefined, 0);
  steps(kit);
  for (const side of SIDES) {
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
    kit.put('metal', GOLD, new THREE.ConeGeometry(0.095, 0.09, 4).rotateY(QUARTER / 2), [lx, ly + 0.11, lz]);
  }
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
  perch(kit);
  reins(kit);
}

function rope(kit: ShowKit) {
  const span = HINGE[0] * 2;
  const sag = [0, 0.2, 0.5, 0.8, 1].map((t): Point => [-t * span, -0.5 * t * (1 - t), 0]);
  kit.tube('satin', CRIMSON, sag, 0.025);
  for (const t of [0, 1]) kit.ball('metal', GOLD, [-t * span, 0, 0], [0.045, 0.034, 0.034]);
}

function reachOf(parts: readonly THREE.BufferGeometry[], middle: THREE.Vector3, y: number, turn: number) {
  const [out, band] = [new THREE.Vector3(), 0.035];
  let reach = 0;
  for (const { attributes } of parts)
    for (let i = 0; i < attributes.position.count; i++) {
      out.fromBufferAttribute(attributes.position, i).sub(middle);
      if (Math.abs(out.y + middle.y - y) > band) continue;
      const off = Math.atan2(out.x, out.z) - turn;
      if (Math.cos(off) > 0.95) reach = Math.max(reach, Math.hypot(out.x, out.z));
    }
  return reach;
}

function charioteer(kit: ShowKit, grain: 'near' | 'far') {
  const { body, head } = stillFigure(GUESTS.charioteer, DRIVING, grain);
  if (grain === 'near') {
    const skull = new THREE.Box3().setFromBufferAttribute(head[0].attributes.position as THREE.BufferAttribute);
    const [middle, size] = [skull.getCenter(new THREE.Vector3()), skull.getSize(new THREE.Vector3())];
    const crown = middle.y + size.y * 0.2;
    const hair = new THREE.Box3().setFromBufferAttribute(head[1].attributes.position as THREE.BufferAttribute);
    kit.ball('metal', GOLD, [middle.x, hair.max.y - 0.004, middle.z], [0.022, 0.012, 0.022]);
    const leaves = 26;
    for (let i = 0; i < leaves; i++) {
      const turn = 0.3 + (i / (leaves - 1)) * (Math.PI * 2 - 0.6);
      const way = turn < Math.PI ? -1 : 1;
      const reach =
        Math.min(reachOf(head, middle, crown, turn), reachOf([head[0]], middle, crown, turn) + 0.024) + 0.003;
      const on = (along: number, up: number, off: number): Point => {
        const at = turn + (way * along) / reach;
        return [middle.x + Math.sin(at) * (reach + off), crown + up, middle.z + Math.cos(at) * (reach + off)];
      };
      for (const up of [1, -1]) {
        const [root, tip] = [on(0, 0, 0), on(0.044, up * 0.022, 0.012)];
        kit.leaf('metal', GOLD, root, on(0.018, up * 0.019, 0.01), tip);
        kit.leaf('metal', SAFFRON, root, on(0.026, up * 0.004, 0.012), tip);
      }
    }
    for (const side of SIDES) {
      const [x, y, z]: Point = [side * 0.178, 1.05, -0.03];
      kit.ball('metal', GOLD, [x, y, z], [0.055, 0.02, 0.055]);
      for (let i = 0; i < 9; i++) {
        const turn = side * (0.2 + i * 0.34);
        const [fx, fz] = [x + Math.sin(turn) * 0.052, z + Math.cos(turn) * 0.052];
        kit.rod('metal', GOLD, [fx, y, fz], [fx + side * 0.006, y - 0.042, fz], 0.0045);
      }
    }
  }
  for (const part of [body, ...head]) kit.put('satin', 0xffffff, part);
}

function carrot(kit: ShowKit) {
  const lure: Point[] = [
    [0, 1.1, 1.68],
    [0, 1.72, 1.95],
    [0, 1.98, 2.26],
  ];
  kit.tube('metal', COPPER, lure, 0.01);
  kit.rod('satin', LINING, lure[2], [0, 1.62, 2.26], 0.003);
  kit.put('satin', 0xf07a1e, new THREE.ConeGeometry(0.034, 0.2, 9), [0, 1.52, 2.26], [Math.PI, 0, 0]);
  for (const [x, z] of [
    [0.02, 0],
    [-0.016, 0.012],
    [0, -0.02],
  ])
    kit.rod('satin', 0x3f8f3a, [0, 1.61, 2.26], [x * 2, 1.7, 2.26 + z * 2], 0.007);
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

const [NOTICED, KNOWN] = [11, 7];

export function createSunwheel(targetNodeId: number, fine = true): VehicleHandle {
  const group = new THREE.Group();
  group.name = `sunwheel-${targetNodeId}`;
  const paints = showPaints(0xffb458);
  mount(group, showpiece('sunwheel', fine, car), paints);
  const wheels = new THREE.Group();
  wheels.name = 'wheels';
  wheels.position.set(0, WHEEL.y, CAR.z);
  mount(wheels, showpiece('sunwheel-wheels', fine, sunWheels), paints);
  group.add(wheels);

  const board = new THREE.Mesh(swatch(new THREE.BoxGeometry(0.66, 0.15, 0.02), 'gloss'), partsMat(fine));
  board.name = 'parts';
  board.position.set(0, 0.5, CAR.z - 0.588);
  group.add(board);

  const rail = new THREE.Group();
  rail.position.set(...HINGE);
  mount(rail, showpiece('sunwheel-rope', fine, rope), paints);
  group.add(rail);
  const doors = (open: number) => {
    rail.rotation.z = open * QUARTER;
  };
  doors(1);

  const driver = (grain: 'near' | 'far') => {
    const seat = new THREE.Group();
    mount(
      seat,
      showpiece(`charioteer-${grain}`, fine, (kit) => charioteer(kit, grain)),
      paints
    );
    return seat;
  };
  const far = driver('far');
  const seat = fine ? new CloseUp(KNOWN, () => [driver('near')], far) : far;
  seat.position.set(0, PERCH.feet, PERCH.z);
  group.add(seat);

  const legs = trotting(paints);
  const team = HORSES.map(({ x, z, prancing, phase }) => {
    const horse = paradeHorse(fine, paints, legs.paints, prancing, phase + (targetNodeId % 5) * 0.13);
    horse.group.position.set(x, TURF, z);
    group.add(horse.group);
    return horse;
  });
  if (fine)
    group.add(
      new CloseUp(NOTICED, () => {
        const near = new THREE.Group();
        const drawn = (kit: ShowKit) => {
          fittings(kit);
          carrot(kit);
        };
        mount(near, showpiece('sunwheel-fittings', true, drawn), paints);
        const sheets = paradeSigns();
        near.add(new THREE.Mesh(mergeGeometries(sheets), litPrints(paradePrints.picture(), { night: 0.4, day: 0.06 })));
        for (const sheet of sheets) sheet.dispose();
        return [near];
      })
    );

  const silk = streamers(SILKS, fine);
  group.add(silk.mesh);
  const gait = createGait(group);
  whileDrawn(silk.mesh, (seconds) => {
    silk.blow(seconds + (targetNodeId % 7));
    const going = gait(seconds);
    wheels.rotation.x = going.metres / WHEEL.radius;
    legs.trot.value.set(going.stride % 1, going.vigour);
    for (const horse of team) horse.move(seconds + (targetNodeId % 11), going);
  });
  eveningLamp(group, { colour: 0xffb458, intensity: 0.07, reach: 4, size: 0.5 }, { x: 0, y: 1.3, z: CAR.z + 0.3 });

  const handle = makeHandle(
    group,
    hitBox(group, [2.4, 3.4, 4.8], 1.7),
    'taxi',
    targetNodeId,
    { tint: [paints.lacquer, legs.paints.lacquer], tintColor: 0xffb458, glow: [paints.glow] },
    { rideOffsetY: 1.6, rideForwardLocal: new THREE.Vector3(0, 0, 1) }
  );
  handle.chassis = CHASSIS;
  handle.entrance = SUNWHEEL_ENTRANCE;
  // `whileDrawn` does nothing for players who prefer stillness, and the wheels must still turn.
  const roll = (metres: number) => {
    wheels.rotation.x = metres / WHEEL.radius;
  };
  handle.room = { ...SUNWHEEL_ROOM, doors, ...(prefersStillness() && { roll }) };
  return handle;
}
