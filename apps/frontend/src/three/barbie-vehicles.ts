// Same footprints as the London set: `placeVehicle` spaces its lanes and rows for those.

import * as THREE from 'three';
import { clearGlass, cornersOf, flank, heartPart, inOpening, outlineOf, SIDES } from './dream/room-bodywork';
import { CAMPER_ENTRANCE, CAMPER_ROOM, camperInterior } from './dream/room-camper';
import { CAMPER, CAMPER_BODY, CAMPER_PANES, CAMPER_SILL } from './dream/room-camper-plan';
import { dreamPrints } from './dream/room-prints';
import { roadsterDoor } from './dream/room-roadster';
import { roadsterBody, roadsterLeaf } from './dream/room-roadster-body';
import { roadsterCabin } from './dream/room-roadster-cabin';
import { ROADSTER, ROADSTER_ARCHES, ROADSTER_PLAN, ROADSTER_WHEEL } from './dream/room-roadster-plan';
import { YACHT_ENTRANCE, YACHT_ROOM, yachtInterior } from './dream/room-yacht';
import { YACHT_VIEW, yachtBody, yachtClosed } from './dream/room-yacht-body';
import { yachtDeck } from './dream/room-yacht-deck';
import { YACHT, YACHT_CABIN, YACHT_PANES } from './dream/room-yacht-plan';
import { furnished } from './interior';
import { litPrints } from './print-book';
import { type Chassis, dress, hitBox, nearby } from './vehicle-assembly';
import { cell, lampsMat, partsMat, type Swatch } from './vehicle-atlas';
import { type CoachKit, chamfered, coachwork } from './vehicle-coach';
import { makeHandle, paintMat, type VehicleHandle } from './vehicle-kit';
import { coachPaint, type PaintPlan, paintPlace } from './vehicle-paint';
import { every, type Outline, rectangle, rounded, wheelCuts, wheelHem } from './vehicle-shell';
import { type CabinPlan, cabinGlass, Glazier } from './vehicle-windows';

const HOT_PINK = 0xff4fa3;
const PEARL = 0xfdf6f9;

export function createConvertible(targetNodeId: number, fine = true): VehicleHandle {
  const group = new THREE.Group();
  group.name = `convertible-${targetNodeId}`;
  const paint = coachPaint(HOT_PINK, 0.15, ROADSTER_PLAN, fine);
  const lamps = lampsMat(fine, 1.7, 0.35);
  const parts = partsMat(fine);
  const screen = clearGlass(0xd6ecf5, 0.1, 0.5);
  screen.side = THREE.DoubleSide;
  dress(group, coachwork('roadster', fine, roadsterBody), { paint, parts, lamps, saloon: screen });
  const { entrance, room, doorman } = roadsterDoor((leaf) =>
    dress(leaf, coachwork('roadster-door', fine, roadsterLeaf), { paint, parts })
  );
  group.add(doorman, roadsterCabin(fine));
  const handle = makeHandle(
    group,
    hitBox(group, [2.3, 1.8, 4.8], 0.9),
    'taxi',
    targetNodeId,
    { tint: [paint], tintColor: 0xff8cc8, glow: [lamps] },
    { rideOffsetY: 1.3, rideForwardLocal: new THREE.Vector3(0, 0, 1) }
  );
  handle.chassis = ROADSTER_CHASSIS;
  handle.entrance = entrance;
  handle.room = room;
  return handle;
}

const ROADSTER_CHASSIS: Chassis = {
  width: 1.8,
  length: 4.5,
  wheels: SIDES.flatMap((side) => ROADSTER_ARCHES.map(({ z }) => ({ x: side * ROADSTER_WHEEL.x, z }))),
  tail: { y: 0.75, z: -2.4 },
  plate: { place: ROADSTER.seat('rear', 0, 0.55, 0.027), height: 0.11 },
};

const CAMPER_WHEEL = { radius: 0.45, width: 0.28, x: 1.03 };
const CAMPER_ARCHES = [2.3, -2.1].map((z) => ({ z, y: CAMPER_WHEEL.radius, radius: 0.55 }));

const CAMPER_PLAN: PaintPlan = {
  key: 'camper',
  width: 2.4,
  height: 3.3,
  rear: -3.6,
  front: 3.5,
  sill: CAMPER_SILL,
  wheels: CAMPER_ARCHES,
  seams: {
    left: [
      [
        [1.74, 2.25],
        [1.74, CAMPER_SILL],
      ],
      [
        [-3.6, 2.46],
        [3.5, 2.46],
      ],
    ],
    rear: [
      [
        [-1, CAMPER_SILL + 0.1],
        [-1, 2.95],
        [1, 2.95],
        [1, CAMPER_SILL + 0.1],
      ],
    ],
  },
  grime: 0.2,
};

const CAMPER_CABIN: CabinPlan = {
  key: 'camper',
  halfWidth: 1.1,
  rear: -3.4,
  front: 3.3,
  decks: [[CAMPER.floor, 2.9]],
  aisle: 0.72,
  rows: [0.7, 1.5],
  lining: 0xf3b9d2,
  ceiling: 0xfff2f7,
  upholstery: '#e85a9c',
  lit: true,
  riders: 0,
};

function camperBody(kit: CoachKit) {
  const { fine } = kit;
  const { door, step, floor, light } = CAMPER;
  const sheet = paintPlace(CAMPER_PLAN);
  const edges = CAMPER_PANES.flatMap(({ face, along }) => (face === 'left' || face === 'right' ? [...along] : []));
  kit.add(
    'paint',
    CAMPER_BODY.skin({
      x: [-0.92, -0.72, -0.7, 0.7, 0.72, 0.92, ...(fine ? [-0.35, 0, 0.35] : [])],
      y: [...light, 2.1, door.head, 2.5, 2.84, ...(fine ? [0.7, 1.04, 1.7] : [])],
      z: [...wheelCuts(CAMPER_ARCHES, fine ? 14 : 7), ...edges, door.rear, door.front, ...(fine ? [2.28, 3.1] : [])],
      curve: fine ? 4 : 2,
      hem: wheelHem(CAMPER_ARCHES, CAMPER_SILL),
      hemTop: 1.04,
      hole: (face, a, b) =>
        (face === 'left' && a > door.rear && a < door.front && b < door.head) ||
        CAMPER_PANES.some((pane) => pane.face === face && inOpening(pane, a, b)),
      sheet,
    })
  );
  for (const pane of CAMPER_PANES) kit.add('paint', cornersOf(CAMPER_BODY, pane, fine, sheet));
  kit.box('underside', [1.3, 0.12, 6.6], [0, 0.4, 0]);
  const middle = (door.rear + door.front) / 2;
  const wide = door.front - door.rear;
  kit.box('pink', [0.05, floor - CAMPER_SILL, wide], [1.165, (floor + CAMPER_SILL) / 2, middle]);
  kit.box('underside', [0.3, 0.1, wide], [1.0, 0.36, middle]);
  kit.box('chrome', [step.reach - 1.16, 0.035, wide - 0.1], [(step.reach + 1.16) / 2, step.top - 0.018, middle], {
    round: 0.012,
  });
  if (fine)
    for (const x of [1.24, 1.285, 1.33]) kit.box('pink', [0.02, 0.006, wide - 0.18], [x, step.top + 0.002, middle]);
  const frame: Outline = [
    [door.rear, CAMPER_SILL + 0.02],
    [door.rear, door.head],
    [door.front, door.head],
    [door.front, CAMPER_SILL + 0.02],
  ];
  kit.trim('pink', CAMPER_BODY.bead('left', rounded(frame, 0.05, 2, 9).slice(1, -1), 0.026, { sides: fine ? 6 : 4 }));

  const stripe = (
    face: 'left' | 'right' | 'rear',
    [from, to]: readonly [number, number],
    name: Swatch,
    y: readonly [number, number]
  ) => kit.trim(name, CAMPER_BODY.patch(face, rounded(rectangle(from, y[0], to, y[1]), 0.02, 1, 0.5), 0.006, 1));
  for (const side of SIDES) {
    const face = flank(side);
    const runs: [number, number][] =
      side === 1
        ? [
            [-3.35, door.rear - 0.03],
            [door.front + 0.03, 3.2],
          ]
        : [[-3.35, 3.2]];
    for (const run of runs) {
      stripe(face, run, 'pink', [1.06, 1.26]);
      stripe(face, run, 'blush', [0.98, 1.03]);
    }
    stripe(face, [-3.35, 2.5], 'blush', [2.42, 2.49]);
    for (const { z, y, radius } of CAMPER_ARCHES) {
      kit.well(side, z, y, radius, 1.17, 0.74, CAMPER_SILL);
      kit.wheel({ side, at: [side * CAMPER_WHEEL.x, y, z], ...CAMPER_WHEEL, rim: 'wireRim', rimShare: 0.62 });
    }
  }
  stripe('rear', [-0.98, 0.98], 'pink', [1.06, 1.26]);
  const roof = (w: number, h: number, d: number, y: number, z: number) =>
    kit.box('pink', [w, h, d], [0, y, z], { round: 0.05 });
  roof(1.9, 0.12, 5.6, 3.28, -0.3);
  kit.box('pearl', [0.7, 0.14, 0.7], [0, 3.38, -1.4], { round: 0.05 });
}

function camperTrim(kit: CoachKit) {
  const { fine } = kit;
  for (const pane of CAMPER_PANES)
    kit.trim('pink', CAMPER_BODY.bead(pane.face, outlineOf(pane, fine), 0.026, { sides: fine ? 5 : 3, closed: true }));
  for (const side of SIDES) {
    const face = flank(side);
    kit.add('lamps', cell(CAMPER_BODY.patch(face, rectangle(-1.6, 2.52, 1.28, 2.98), 0.01, 1), 'camperName'));
    kit.lamp(
      { layer: 'lamps', lens: 'headlamp', bezel: 'chrome', radius: 0.14 },
      CAMPER_BODY.seat('front', side * 0.78, 0.84, 0.03)
    );
    const cluster = (y: number) => CAMPER_BODY.seat('rear', side * 0.92, y, 0.03);
    kit.lamp({ layer: 'lamps', lens: 'tail', bezel: 'chrome', radius: 0.075 }, cluster(0.92));
    kit.lamp({ layer: 'parts', lens: 'amber', bezel: 'chrome', radius: 0.055 }, cluster(0.74));
    kit.trim('chrome', chamfered(0.17, 0.03, 0.03, 0.01), CAMPER_BODY.seat(face, 1.9, 1.16, 0.02));
  }
  kit.add('lamps', cell(CAMPER_BODY.patch('rear', rectangle(-0.95, 2.48, 0.72, 2.76), 0.01, 1), 'camperName'));
  for (const face of ['front', 'rear'] as const) {
    const bar = every(-1.02, 1.02, 0.34).map((x): [number, number] => [x, 0.46]);
    kit.trim('chrome', CAMPER_BODY.bead(face, bar, 0.065, { sides: fine ? 8 : 4, lift: 0.08 }));
  }
  kit.trim('gloss', chamfered(0.62, 0.17, 0.03, 0.012), CAMPER_BODY.seat('rear', 0, 0.64, 0.004));
  const grille = rounded(rectangle(-0.42, 0.66, 0.42, 0.98), 0.08, 3, 0.4);
  kit.add('parts', cell(CAMPER_BODY.patch('front', grille, 0.01), 'mesh'));
  kit.trim('chrome', CAMPER_BODY.bead('front', grille, 0.02, { sides: 4, closed: true }));
  if (!fine) return;
  kit.trim('pearl', heartPart(0.13, 0.03, fine), CAMPER_BODY.seat('rear', 0, 1.16, 0.012));
  for (const x of [0.88, 1.08]) {
    kit.rod('chrome', CAMPER_BODY.at('rear', x, 2.44, 0.1), CAMPER_BODY.at('rear', x, 3.08, 0.1), 0.018);
  }
  for (const y of every(2.5, 3.0, 0.166)) {
    kit.rod('chrome', CAMPER_BODY.at('rear', 0.88, y, 0.1), CAMPER_BODY.at('rear', 1.08, y, 0.1), 0.014);
  }
}

function camperClosed(kit: CoachKit) {
  const { door, floor } = CAMPER;
  const glazier = new Glazier(kit, CAMPER_CABIN);
  for (const pane of CAMPER_PANES)
    glazier.pane(CAMPER_BODY, pane.face, outlineOf(pane, kit.fine), 0, pane.along[1] > 1.8 ? 2 : 1);
  const doorway = new THREE.PlaneGeometry(door.front - door.rear, door.head - floor).rotateY(Math.PI / 2);
  glazier.sheet(doorway.translate(1.1, (door.head + floor) / 2, (door.front + door.rear) / 2), true);
}

const LEAF = { thick: 0.036, x: 1.145 };

function camperLeaf(kit: CoachKit, hinge: number, way: number) {
  const { door, floor } = CAMPER;
  const [wide, tall] = [(door.front - door.rear) / 2 - 0.012, door.head - floor - 0.02];
  const [z, low, high] = [hinge + (way * wide) / 2 + way * 0.006, floor + 0.01, floor + 0.01 + tall];
  const window = { along: [z - wide / 2 + 0.085, z + wide / 2 - 0.085], up: [floor + 0.92, high - 0.12] } as const;
  const light = (inset: number) =>
    rounded(
      rectangle(window.along[0] + inset, window.up[0] + inset, window.along[1] - inset, window.up[1] - inset),
      (window.along[1] - window.along[0]) / 2 - inset,
      kit.fine ? 5 : 3,
      1
    );
  const shapeOf = (line: Outline) => new THREE.Shape(line.map(([a, b]) => new THREE.Vector2(a, b)));
  const panel = shapeOf(rounded(rectangle(z - wide / 2, low, z + wide / 2, high), 0.02, 1, 1));
  panel.holes.push(shapeOf(light(0)));
  const upright = new THREE.Matrix4().makeRotationY(-Math.PI / 2);
  const slice = new THREE.ExtrudeGeometry(panel, { depth: LEAF.thick, bevelEnabled: false });
  kit.trim('pink', slice, upright.clone().setPosition(LEAF.x + LEAF.thick / 2, 0, 0));
  kit.add('glass', new THREE.ShapeGeometry(shapeOf(light(0))), upright.clone().setPosition(LEAF.x, 0, 0));
  for (const side of SIDES) {
    const x = LEAF.x + side * (LEAF.thick / 2 + 0.002);
    const facing = new THREE.Matrix4().makeRotationY((side * Math.PI) / 2);
    const rim = light(-0.004).map(([a, b]) => new THREE.Vector3(x, b, a));
    kit.trim(
      'pearl',
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rim, true, 'catmullrom', 0), rim.length, 0.016, 5, true)
    );
    kit.box('pearl', [0.008, 0.62, wide - 0.13], [x, floor + 0.44, z], { round: 0.003 });
    kit.trim('pink', heartPart(0.085, 0.014, true), facing.clone().setPosition(x + side * 0.003, floor + 0.47, z));
    const grip = hinge + way * (wide - 0.042);
    kit.rod(
      'brass',
      new THREE.Vector3(x + side * 0.03, floor + 0.86, grip),
      new THREE.Vector3(x + side * 0.03, floor + 1.12, grip),
      0.011
    );
  }
}

function camperDoors(group: THREE.Group, parts: THREE.Material, fine: boolean) {
  const { door } = CAMPER;
  const glass = clearGlass();
  const leaves = [
    { key: 'rear', hinge: door.rear + 0.012, way: 1 },
    { key: 'front', hinge: door.front - 0.012, way: -1 },
  ].map(({ key, hinge, way }) => {
    const hung = new THREE.Group();
    hung.position.set(LEAF.x, 0, hinge);
    const leaf = new THREE.Group();
    leaf.position.copy(hung.position).negate();
    dress(
      leaf,
      coachwork(`camper-leaf-${key}`, fine, (kit) => camperLeaf(kit, hinge, way)),
      { parts, glass }
    );
    hung.add(leaf);
    return { hung, way };
  });
  // Must be an LOD: mergeStatic leaves those alone, so the leaves can still move.
  const doors = new THREE.LOD();
  doors.name = 'camper-doors';
  doors.add(...leaves.map(({ hung }) => hung));
  group.add(doors);
  const swing = (open: number) => {
    for (const { hung, way } of leaves) hung.rotation.y = (-way * open * Math.PI) / 2;
  };
  swing(1);
  return swing;
}

const CAMPER_CHASSIS: Chassis = {
  width: 2.35,
  length: 7,
  wheels: SIDES.flatMap((side) => CAMPER_ARCHES.map(({ z }) => ({ x: side * CAMPER_WHEEL.x, z }))),
  tail: { y: 0.9, z: -3.75 },
  plate: { place: CAMPER_BODY.seat('rear', 0, 0.64, 0.021), height: 0.12 },
};

export function createDreamCamper(targetNodeId: number, fine = true): VehicleHandle {
  const group = new THREE.Group();
  group.name = `dream-camper-${targetNodeId}`;
  const paint = coachPaint(PEARL, 0.05, CAMPER_PLAN, fine);
  const lamps = lampsMat(fine, 1.3, 0.35);
  const parts = partsMat(fine);
  dress(
    group,
    coachwork('camper', fine, (kit) => {
      camperBody(kit);
      camperTrim(kit);
    }),
    { paint, parts, lamps }
  );
  const closed = new THREE.Group();
  dress(closed, coachwork('camper-closed', fine, camperClosed), { glass: cabinGlass(CAMPER_CABIN, fine) });
  const rooms = furnished(camperInterior, fine, closed);
  const panes = (kit: CoachKit) => {
    for (const pane of CAMPER_PANES)
      kit.add('glass', CAMPER_BODY.patch(pane.face, outlineOf(pane, true), 0.002, pane.along[1] > 1.8 ? 3 : 1));
  };
  group.add(rooms.inside, nearby(camperInterior.reach, 'camper-panes', panes, { glass: clearGlass() }));
  const doors = camperDoors(group, parts, fine);
  const handle = makeHandle(
    group,
    hitBox(group, [2.8, 3.6, 7.8], 1.8),
    'bus',
    targetNodeId,
    { tint: [paint], tintColor: 0xff8cc8, glow: [lamps] },
    { rideOffsetY: 1.9, rideForwardLocal: new THREE.Vector3(0, 0, 1) }
  );
  handle.chassis = CAMPER_CHASSIS;
  handle.entrance = CAMPER_ENTRANCE;
  handle.room = { ...CAMPER_ROOM, doors, gait: 'road' };
  return handle;
}

function yachtGate(group: THREE.Group, parts: THREE.Material, fine: boolean) {
  const { deck, gate, rail } = YACHT;
  const hung = new THREE.Group();
  hung.position.set(1.27, 0, gate[1]);
  const leaf = (kit: CoachKit) => {
    const long = gate[1] - gate[0] - 0.04;
    const up = (z: number, y: number) => new THREE.Vector3(0, deck + y, -z);
    for (const z of [0.02, long / 2, long]) kit.rod('chrome', up(z, 0.06), up(z, rail), 0.016);
    for (const y of [0.1, rail]) kit.rod('pink', up(0.02, y), up(long, y), y === rail ? 0.03 : 0.018);
    if (fine) for (const y of [0.4, 0.7]) kit.rod('chrome', up(0.02, y), up(long, y), 0.01);
    const facing = new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(-0.02, deck + 0.55, -long / 2);
    kit.trim('pink', heartPart(0.17, 0.04, fine), facing);
  };
  dress(hung, coachwork('yacht-gate', fine, leaf), { parts });
  const gates = new THREE.LOD();
  gates.name = 'yacht-gate';
  gates.add(hung);
  group.add(gates);
  const swing = (open: number) => {
    hung.rotation.y = -Math.PI * open;
  };
  swing(1);
  return swing;
}

export function createPinkYacht(targetNodeId: number, fine = true): VehicleHandle {
  const group = new THREE.Group();
  group.name = `pink-yacht-${targetNodeId}`;
  const paint = paintMat(PEARL, 0.05);
  const pink = paintMat(HOT_PINK, 0.15);
  const lamps = lampsMat(fine, 1.7, 0.35);
  const parts = partsMat(fine);
  dress(group, coachwork('yacht', fine, yachtBody), {
    paint,
    accent: pink,
    parts,
    lamps,
    saloon: clearGlass(0xffb3d6, 0.34),
    prints: litPrints(dreamPrints.picture(), { night: 0.16, day: 0.04 }),
  });
  const closed = new THREE.Group();
  dress(closed, coachwork('yacht-closed', fine, yachtClosed), { glass: cabinGlass(YACHT_VIEW, fine) });
  const lounge = furnished(yachtInterior, fine, closed);
  const panes = (kit: CoachKit) => {
    for (const pane of YACHT_PANES) kit.add('glass', YACHT_CABIN.patch(pane.face, outlineOf(pane, true), 0.002, 1));
  };
  group.add(lounge.inside, nearby(yachtInterior.reach, 'yacht-panes', panes, { glass: clearGlass() }));
  group.add(yachtDeck(fine));
  const doors = yachtGate(group, parts, fine);
  const handle = makeHandle(
    group,
    hitBox(group, [3.4, 3.6, 8], 1.4),
    'river',
    targetNodeId,
    { tint: [pink, paint], tintColor: 0xff8cc8, glow: [lamps] },
    { rideOffsetY: 1.8, rideForwardLocal: new THREE.Vector3(0, 0, 1) }
  );
  handle.entrance = YACHT_ENTRANCE;
  handle.room = { ...YACHT_ROOM, doors };
  return handle;
}
