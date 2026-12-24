// Same footprints as the London set: `placeVehicle` spaces its lanes and rows for those.

import * as THREE from 'three';
import { type Chassis, dress, hitBox } from './vehicle-assembly';
import { cell, lampsMat, partsMat, type Swatch } from './vehicle-atlas';
import { deckRail, hullShell, layHull } from './vehicle-boats';
import { type CoachKit, chamfered, coachwork } from './vehicle-coach';
import { makeHandle, paintMat, type VehicleHandle } from './vehicle-kit';
import { coachPaint, type PaintPlan, paintPlace } from './vehicle-paint';
import { every, type Outline, rectangle, rounded, Shell, wheelCuts, wheelHem } from './vehicle-shell';
import { type CabinPlan, cabinGlass, Glazier } from './vehicle-windows';

const HOT_PINK = 0xff4fa3;
const PEARL = 0xfdf6f9;

function heartShape(size: number): THREE.Shape {
  const s = size;
  const heart = new THREE.Shape();
  heart.moveTo(0, -s * 0.9);
  heart.bezierCurveTo(-s * 1.2, -s * 0.1, -s * 0.9, s * 0.9, 0, s * 0.35);
  heart.bezierCurveTo(s * 0.9, s * 0.9, s * 1.2, -s * 0.1, 0, -s * 0.9);
  return heart;
}

const SIDES = [1, -1] as const;
const { clamp } = THREE.MathUtils;
const flank = (side: 1 | -1) => (side === 1 ? 'left' : 'right');

function heartPart(size: number, depth: number, fine: boolean): THREE.BufferGeometry {
  return new THREE.ExtrudeGeometry(heartShape(size), { depth, bevelEnabled: false, curveSegments: fine ? 10 : 4 });
}

const ROADSTER_WHEEL = { radius: 0.35, width: 0.2, x: 0.79 };
const ROADSTER_ARCHES = [1.45, -1.35].map((z) => ({ z, y: ROADSTER_WHEEL.radius, radius: 0.42 }));
const ROADSTER_SILL = 0.23;
const COCKPIT = { half: 0.68, rear: -1.12, front: 0.6 };

const ROADSTER = new Shell({
  width: 1.86,
  bottom: ROADSTER_SILL,
  top: 0.94,
  rear: -2.28,
  front: 2.32,
  round: [0.12, 0.09, 0.2],
  shape: (p) => {
    const up = (p.y - ROADSTER_SILL) / 0.71;
    const nose = clamp((p.z - 0.6) / 1.72, 0, 1);
    const tail = clamp((-p.z - 1) / 1.28, 0, 1);
    p.x *= 1 - 0.05 * ((up - 0.62) / 0.62) ** 2 - 0.12 * nose ** 2 - 0.1 * tail ** 2;
    const across = (p.x / 0.9) ** 2;
    p.z -= Math.sign(p.z) * 0.16 * across * clamp((Math.abs(p.z) - 1.5) / 0.75, 0, 1);
    p.z -= 0.14 * clamp((up - 0.4) / 0.6, 0, 1) ** 2 * clamp((p.z - 1.9) / 0.4, 0, 1);
    const high = clamp(up, 0, 1) ** 3;
    p.y += high * (0.13 * tail ** 2 * clamp((across - 0.45) / 0.4, 0, 1) - 0.12 * nose ** 1.6 - 0.05 * tail);
    p.y += high * 0.05 * (1 - across) * nose ** 0.6;
  },
});

const ROADSTER_PLAN: PaintPlan = {
  key: 'roadster',
  width: 1.86,
  height: 1.05,
  rear: -2.3,
  front: 2.35,
  sill: ROADSTER_SILL,
  wheels: ROADSTER_ARCHES,
  seams: {
    left: [
      [
        [0.62, 0.95],
        [0.6, 0.34],
        [-0.48, 0.34],
        [-0.52, 0.95],
      ],
    ],
    rear: [
      [
        [-0.56, 0.95],
        [-0.5, 0.62],
        [0.5, 0.62],
        [0.56, 0.95],
      ],
    ],
    top: [
      [
        [-0.62, 0.72],
        [-0.5, 2.1],
      ],
      [
        [0.62, 0.72],
        [0.5, 2.1],
      ],
      [
        [-0.56, -1.3],
        [0.56, -1.3],
      ],
    ],
  },
  grime: 0.25,
};

function roadsterBody(kit: CoachKit) {
  const { fine } = kit;
  const { half, rear, front } = COCKPIT;
  kit.add(
    'paint',
    ROADSTER.skin({
      x: [-half, half, ...(fine ? [-0.4, -0.2, 0, 0.2, 0.4] : [0])],
      y: fine ? [0.42, 0.58, 0.72] : [0.6],
      z: [...wheelCuts(ROADSTER_ARCHES, fine ? 14 : 8), rear, front, ...(fine ? [-0.5, 0, -1.7, -2, 1.7, 2] : [])],
      curve: fine ? 4 : 2,
      hem: wheelHem(ROADSTER_ARCHES, ROADSTER_SILL),
      hemTop: 0.8,
      hole: (face, a, b) => face === 'top' && Math.abs(a) < half && b > rear && b < front,
      sheet: paintPlace(ROADSTER_PLAN),
    })
  );
  kit.box('underside', [1.12, 0.1, 4.1], [0, 0.3, 0]);
  const length = front - rear;
  const middle = (front + rear) / 2;
  kit.box('blush', [half * 2 + 0.1, 0.04, length + 0.1], [0, 0.5, middle]);
  for (const side of SIDES) {
    kit.box('pearl', [0.05, 0.46, length + 0.1], [side * (half + 0.015), 0.72, middle]);
    kit.trim(
      'chrome',
      ROADSTER.bead(
        'top',
        [
          [side * half, rear],
          [side * half, 0],
          [side * half, front],
        ],
        0.02,
        { sides: 5 }
      )
    );
  }
  for (const z of [rear - 0.02, front + 0.02]) {
    kit.box('pearl', [half * 2, 0.46, 0.05], [0, 0.72, z]);
    kit.trim(
      'chrome',
      ROADSTER.bead(
        'top',
        every(-half, half, half / 2).map((x): [number, number] => [x, z]),
        0.02,
        { sides: 5 }
      )
    );
  }
}

function roadsterSeats(kit: CoachKit) {
  for (const z of [-0.02, -0.82]) {
    for (const x of [-0.33, 0.33]) {
      kit.box('pearl', [0.56, 0.2, 0.52], [x, 0.66, z], { round: 0.07 });
      kit.box('pearl', [0.56, 0.52, 0.14], [x, 0.94, z - 0.28], { round: 0.06, turn: [-0.18, 0, 0] });
      kit.box('blush', [0.4, 0.4, 0.02], [x, 0.94, z - 0.2], { round: 0.01, turn: [-0.18, 0, 0] });
    }
  }
  kit.box('blush', [1.3, 0.16, 0.16], [0, 0.88, 0.5], { round: 0.05 });
  const wheel = new THREE.TorusGeometry(0.16, 0.018, kit.fine ? 8 : 5, kit.fine ? 24 : 12);
  kit.trim('pink', wheel, new THREE.Matrix4().makeRotationX(-1.1).setPosition(-0.33, 1.0, 0.3));
  kit.box('chrome', [0.03, 0.03, 0.26], [-0.33, 0.95, 0.4], { turn: [0.47, 0, 0] });
}

function roadsterTrim(kit: CoachKit) {
  const { fine } = kit;
  for (const side of SIDES) {
    for (const { z, y, radius } of ROADSTER_ARCHES) {
      kit.well(side, z, y, radius, 0.9, 0.56, ROADSTER_SILL);
      kit.wheel({ side, at: [side * ROADSTER_WHEEL.x, y, z], ...ROADSTER_WHEEL, rim: 'wireRim', rimShare: 0.68 });
    }
    const line = every(-2.05, 1.95, fine ? 0.25 : 1).map((z): [number, number] => [z, 0.6]);
    kit.trim('chrome', ROADSTER.bead(flank(side), line, 0.016, { sides: 4 }));
    kit.trim('chrome', chamfered(0.17, 0.03, 0.03, 0.01), ROADSTER.seat(flank(side), -0.36, 0.76, 0.02));
    const headlamp = ROADSTER.seat('front', side * 0.58, 0.68, 0.02);
    kit.lamp({ layer: 'lamps', lens: 'headlamp', bezel: 'chrome', radius: 0.12 }, headlamp);
    const tail = ROADSTER.seat('rear', side * 0.7, 0.76, 0.02);
    kit.lamp({ layer: 'lamps', lens: 'tail', bezel: 'chrome', radius: 0.07 }, tail);
    kit.lamp(
      { layer: 'parts', lens: 'clear', bezel: 'chrome', radius: 0.045 },
      ROADSTER.seat('rear', side * 0.7, 0.58, 0.02)
    );
    const root = ROADSTER.at(flank(side), 0.62, 0.88);
    const mirror = root.clone().add(new THREE.Vector3(side * 0.12, 0.13, 0));
    kit.rod('chrome', root, mirror, 0.011);
    kit.box('chrome', [0.15, 0.1, 0.06], [mirror.x, mirror.y, mirror.z], { round: 0.03 });
    kit.rod('chrome', new THREE.Vector3(side * 0.74, 0.92, 0.62), new THREE.Vector3(side * 0.66, 1.36, 0.4), 0.018);
  }
  kit.rod('chrome', new THREE.Vector3(-0.66, 1.36, 0.4), new THREE.Vector3(0.66, 1.36, 0.4), 0.018);
  for (const face of ['front', 'rear'] as const) {
    const bar = every(-0.82, 0.82, fine ? 0.205 : 0.41).map((x): [number, number] => [x, 0.4]);
    kit.trim('chrome', ROADSTER.bead(face, bar, 0.055, { sides: fine ? 8 : 4, lift: 0.07 }));
    if (!fine) continue;
    for (const x of [-0.42, 0.42]) {
      kit.trim('chrome', chamfered(0.06, 0.2, 0.08, 0.025), ROADSTER.seat(face, x, 0.42, 0.11));
    }
  }
  kit.add('parts', cell(ROADSTER.patch('front', rounded(rectangle(-0.36, 0.54, 0.36, 0.7), 0.05, 2), 0.01), 'mesh'));
  kit.trim('pearl', heartPart(0.09, 0.03, fine), ROADSTER.seat('front', 0, 0.8, 0.01));
  kit.trim('pearl', heartPart(0.08, 0.03, fine), ROADSTER.seat('rear', 0, 0.78, 0.01));
  kit.trim('gloss', chamfered(0.6, 0.15, 0.03, 0.012), ROADSTER.seat('rear', 0, 0.55, 0.01));
}

export function createConvertible(targetNodeId: number, fine = true): VehicleHandle {
  const group = new THREE.Group();
  group.name = `convertible-${targetNodeId}`;
  const paint = coachPaint(HOT_PINK, 0.15, ROADSTER_PLAN, fine);
  const lamps = lampsMat(fine, 1.7, 0.35);
  dress(
    group,
    coachwork('roadster', fine, (kit) => {
      roadsterBody(kit);
      roadsterSeats(kit);
      roadsterTrim(kit);
    }),
    { paint, parts: partsMat(fine), lamps }
  );
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(1.36, 0.48),
    new THREE.MeshStandardMaterial({
      color: 0xd6ecf5,
      roughness: 0.06,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  screen.rotation.x = -0.46;
  screen.position.set(0, 1.14, 0.51);
  group.add(screen);
  const handle = makeHandle(
    group,
    hitBox(group, [2.3, 1.8, 4.8], 0.9),
    'taxi',
    targetNodeId,
    { tint: [paint], tintColor: 0xff8cc8, glow: [lamps] },
    { rideOffsetY: 1.3, rideForwardLocal: new THREE.Vector3(0, 0, 1) }
  );
  handle.chassis = ROADSTER_CHASSIS;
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
const CAMPER_SILL = 0.32;

const CAMPER_BODY = new Shell({
  width: 2.4,
  bottom: CAMPER_SILL,
  top: 3.2,
  rear: -3.6,
  front: 3.5,
  round: [0.2, 0.22, 0.2],
  shape: (p) => {
    const up = clamp((p.y - 1.2) / 2, 0, 1);
    const fore = clamp((p.z - 2.2) / 1.3, 0, 1);
    p.x *= 1 - 0.03 * up ** 2;
    p.z -= fore * 0.55 * Math.max(0, 1 - Math.abs(p.y - 2.1) / 0.75) ** 0.8;
    p.y += 0.05 * (1 - (p.x / 1.2) ** 2) * clamp((p.y - 2.8) / 0.4, 0, 1);
  },
});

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
        [-0.95, CAMPER_SILL],
        [-0.95, 2.2],
        [-0.15, 2.2],
        [-0.15, CAMPER_SILL],
      ],
      [
        [1.72, 2.25],
        [1.72, CAMPER_SILL],
      ],
      [
        [-3.6, 2.42],
        [3.5, 2.42],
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
  grime: 0.3,
};

const CAMPER_CABIN: CabinPlan = {
  key: 'camper',
  halfWidth: 1.1,
  rear: -3.4,
  front: 3.3,
  decks: [[0.7, 2.9]],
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
  kit.add(
    'paint',
    CAMPER_BODY.skin({
      x: fine ? [-0.7, -0.35, 0, 0.35, 0.7] : [0],
      y: fine ? [0.7, 1.04, 1.35, 1.7, 2.1, 2.45, 2.8] : [1.35, 2.1, 2.85],
      z: [...wheelCuts(CAMPER_ARCHES, fine ? 14 : 7), ...(fine ? [-1, 0, 1, 3.1] : [0])],
      curve: fine ? 4 : 2,
      hem: wheelHem(CAMPER_ARCHES, CAMPER_SILL),
      hemTop: 1.04,
      sheet: paintPlace(CAMPER_PLAN),
    })
  );
  kit.box('underside', [1.3, 0.12, 6.6], [0, 0.4, 0]);
  const stripe = (
    face: 'left' | 'right' | 'rear',
    [from, to]: readonly [number, number],
    name: Swatch,
    y: readonly [number, number]
  ) => kit.trim(name, CAMPER_BODY.patch(face, rounded(rectangle(from, y[0], to, y[1]), 0.02, 1, 0.5), 0.006, 1));
  for (const side of SIDES) {
    const face = flank(side);
    stripe(face, [-3.35, 3.2], 'pink', [1.06, 1.3]);
    stripe(face, [-3.35, 3.2], 'blush', [0.98, 1.03]);
    stripe(face, [-3.35, 2.5], 'blush', [2.3, 2.4]);
    for (const { z, y, radius } of CAMPER_ARCHES) {
      kit.well(side, z, y, radius, 1.17, 0.74, CAMPER_SILL);
      kit.wheel({ side, at: [side * CAMPER_WHEEL.x, y, z], ...CAMPER_WHEEL, rim: 'wireRim', rimShare: 0.62 });
    }
  }
  stripe('rear', [-0.98, 0.98], 'pink', [1.06, 1.3]);
  const roof = (w: number, h: number, d: number, y: number, z: number) =>
    kit.box('pink', [w, h, d], [0, y, z], { round: 0.05 });
  roof(1.9, 0.12, 5.6, 3.28, -0.3);
  kit.box('pearl', [0.7, 0.14, 0.7], [0, 3.38, -1.4], { round: 0.05 });
}

function camperTrim(kit: CoachKit) {
  const { fine } = kit;
  const glazier = new Glazier(kit, CAMPER_CABIN);
  const cut = (box: Outline) => rounded(box, 0.12, fine ? 4 : 2, 0.6);
  for (const side of SIDES) {
    const face = flank(side);
    for (const [from, to] of [
      [-3.2, -2.2],
      [-2.05, -1.1],
      [0, 1.55],
    ]) {
      glazier.pane(CAMPER_BODY, face, cut(rectangle(from, 1.48, to, 2.16)), 0.02, 1);
    }
    glazier.pane(CAMPER_BODY, face, cut(rectangle(1.86, 1.48, 2.7, 2.1)), 0.02, 2);
    glazier.pane(CAMPER_BODY, face, cut(rectangle(-0.82, 1.48, -0.28, 2.1)), 0.02, 1);
    kit.add('lamps', cell(CAMPER_BODY.patch(face, rectangle(-1.6, 2.52, 1.28, 2.98), 0.01, 1), 'camperName'));
    kit.lamp(
      { layer: 'lamps', lens: 'headlamp', bezel: 'chrome', radius: 0.14 },
      CAMPER_BODY.seat('front', side * 0.78, 0.84, 0.03)
    );
    const cluster = (y: number) => CAMPER_BODY.seat('rear', side * 0.92, y, 0.03);
    kit.lamp({ layer: 'lamps', lens: 'tail', bezel: 'chrome', radius: 0.075 }, cluster(0.92));
    kit.lamp({ layer: 'parts', lens: 'amber', bezel: 'chrome', radius: 0.055 }, cluster(0.74));
    kit.trim('chrome', chamfered(0.17, 0.03, 0.03, 0.01), CAMPER_BODY.seat(face, 1.86, 1.18, 0.02));
  }
  glazier.pane(CAMPER_BODY, 'front', cut(rectangle(-0.92, 1.42, 0.92, 2.1)), 0.02, 3);
  glazier.pane(CAMPER_BODY, 'front', cut(rectangle(-0.7, 2.5, 0.7, 2.9)), 0.02, 2);
  glazier.pane(CAMPER_BODY, 'rear', cut(rectangle(-0.72, 1.56, 0.72, 2.22)), 0.02, 1);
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
  kit.trim('pearl', heartPart(0.13, 0.03, fine), CAMPER_BODY.seat('rear', 0, 1.18, 0.012));
  for (const x of [0.88, 1.08]) {
    kit.rod('chrome', CAMPER_BODY.at('rear', x, 2.44, 0.1), CAMPER_BODY.at('rear', x, 3.08, 0.1), 0.018);
  }
  for (const y of every(2.5, 3.0, 0.166)) {
    kit.rod('chrome', CAMPER_BODY.at('rear', 0.88, y, 0.1), CAMPER_BODY.at('rear', 1.08, y, 0.1), 0.014);
  }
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
  dress(
    group,
    coachwork('camper', fine, (kit) => {
      camperBody(kit);
      camperTrim(kit);
    }),
    { paint, parts: partsMat(fine), lamps, glass: cabinGlass(CAMPER_CABIN, fine) }
  );
  const handle = makeHandle(
    group,
    hitBox(group, [2.8, 3.6, 7.8], 1.8),
    'bus',
    targetNodeId,
    { tint: [paint], tintColor: 0xff8cc8, glow: [lamps] },
    { rideOffsetY: 1.9, rideForwardLocal: new THREE.Vector3(0, 0, 1) }
  );
  handle.chassis = CAMPER_CHASSIS;
  return handle;
}

// ---------------------------------------------------------------------------
// DREAM SLIDE — a pastel tower set into the frontage with a spiral slide wrapping its
// turret and a glowing arched entrance where the slide plunges underground.
// ---------------------------------------------------------------------------
const YACHT_HULL = hullShell({ width: 2.9, top: 0.98, stern: -3.3, bow: 4.2, sheer: 0.4 });

const YACHT_SALOON = new Shell({
  width: 2.0,
  bottom: 0.9,
  top: 2.0,
  rear: -2.3,
  front: 1.5,
  round: [0.18, 0.16, 0.24],
  shape: (p) => {
    const up = clamp((p.y - 1) / 1, 0, 1);
    p.x *= 1 - 0.1 * up ** 1.5;
    p.z -= 0.75 * up * clamp((p.z + 0.4) / 1.9, 0, 1) ** 1.4;
  },
});

const YACHT_CABIN: CabinPlan = {
  key: 'yacht',
  halfWidth: 0.95,
  rear: -2.2,
  front: 1.3,
  decks: [[0.95, 1.95]],
  aisle: 0.6,
  rows: [0.6, 1.1],
  lining: 0xf3c4d8,
  ceiling: 0xfff4f8,
  upholstery: '#e85a9c',
  lit: true,
  riders: 0,
};

function yacht(kit: CoachKit) {
  const { fine } = kit;
  layHull(kit, YACHT_HULL, 'pink');
  deckRail(kit, YACHT_HULL, 'chrome', -3.0, 0.4);
  kit.add(
    'accent',
    YACHT_SALOON.skin({
      x: fine ? [-0.5, 0, 0.5] : [],
      y: fine ? [1.2, 1.5, 1.7] : [1.4],
      z: fine ? [-1, 0, 0.5, 1] : [0],
      curve: fine ? 4 : 1,
    })
  );
  const glazier = new Glazier(kit, YACHT_CABIN);
  const cut = (box: Outline) => rounded(box, 0.14, fine ? 4 : 2, 0.4);
  for (const side of SIDES) {
    glazier.pane(YACHT_SALOON, flank(side), cut(rectangle(-1.95, 1.35, -0.5, 1.72)), 0.016, 1);
    glazier.pane(YACHT_SALOON, flank(side), cut(rectangle(-0.35, 1.35, 1.05, 1.72)), 0.016, 2);
    for (const x of [-0.45, 0.45]) kit.box('pearl', [0.55, 0.14, 1.1], [x, 1.02, -2.75], { round: 0.05 });
  }
  glazier.pane(YACHT_SALOON, 'front', cut(rectangle(-0.72, 1.32, 0.72, 1.74)), 0.016, 2);
  kit.box('pearl', [1.95, 0.09, 2.5], [0, 2.05, -1.1], { round: 0.035 });
  kit.box('pink', [1.6, 0.16, 0.5], [0, 2.17, -1.9], { round: 0.06 });
  kit.rod('chrome', new THREE.Vector3(0, 2.05, -2.2), new THREE.Vector3(0, 3.3, -2.35), 0.024);
  for (const turn of [Math.PI / 2, -Math.PI / 2]) {
    const flag = new THREE.PlaneGeometry(0.6, 0.36).rotateY(turn).translate(0, 3.08, -2.65);
    kit.trim('pink', flag);
  }
  kit.trim('pearl', heartPart(0.16, 0.04, fine), YACHT_HULL.seat('rear', 0, 0.55, 0.01));
  const bow = YACHT_HULL.at('top', 0, 3.6);
  kit.lamp(
    { layer: 'lamps', lens: 'headlamp', bezel: 'chrome', radius: 0.09 },
    new THREE.Matrix4().setPosition(bow.x, bow.y + 0.12, bow.z)
  );
}

export function createPinkYacht(targetNodeId: number, fine = true): VehicleHandle {
  const group = new THREE.Group();
  group.name = `pink-yacht-${targetNodeId}`;
  const paint = paintMat(PEARL, 0.05);
  const pink = paintMat(HOT_PINK, 0.15);
  const lamps = lampsMat(fine, 1.7, 0.35);
  dress(group, coachwork('yacht', fine, yacht), {
    paint,
    accent: pink,
    parts: partsMat(fine),
    lamps,
    glass: cabinGlass(YACHT_CABIN, fine),
  });
  return makeHandle(
    group,
    hitBox(group, [3.4, 3.6, 8], 1.4),
    'river',
    targetNodeId,
    { tint: [pink, paint], tintColor: 0xff8cc8, glow: [lamps] },
    { rideOffsetY: 1.8, rideForwardLocal: new THREE.Vector3(0, 0, 1) }
  );
}
