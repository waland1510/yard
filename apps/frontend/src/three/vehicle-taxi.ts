import * as THREE from 'three';
import { clearPanes, dissolving, sampleOfGlass } from './clear-glass';
import { CloseUp } from './close-up';
import { holeIn, withHoles } from './cut-out';
import { furnished } from './interior';
import { TAXI_YELLOW } from './palette';
import { METER, TAXI_ROOM, TAXI_VIEW, taxiInterior } from './room-taxi';
import { hangDoors } from './taxi-door';
import { taxiMeter } from './taxi-meter';
import { paneOf, TAXI_BODY, TAXI_CABIN, TAXI_SILL } from './taxi-plan';
import { type Chassis, dress, hitBox } from './vehicle-assembly';
import { cell, lampsMat, partsMat } from './vehicle-atlas';
import { type CoachKit, chamfered, coachwork } from './vehicle-coach';
import { block, type Entrance, makeHandle, type VehicleHandle } from './vehicle-kit';
import { coachPaint, type PaintPlan, paintPlace } from './vehicle-paint';
import { every, type Outline, rectangle, rounded, Shell, wheelCuts, wheelHem } from './vehicle-shell';
import { type CabinPlan, cabinGlass, Glazier } from './vehicle-windows';

export { TAXI_BODY, TAXI_CABIN } from './taxi-plan';

/** `hover` tints the bodywork: dark paint needs a dim one to keep its colour. */
interface TaxiPaint {
  body?: number;
  hover?: number;
}

const SIDES = [1, -1] as const;
const WHEEL = { radius: 0.36, width: 0.22, x: 0.79 };
const AXLES = [1.44, -1.42] as const;
const ARCH = 0.435;
const ARCHES = AXLES.map((z) => ({ z, y: WHEEL.radius, radius: ARCH }));

const flank = (side: 1 | -1) => (side === 1 ? 'left' : 'right');

const PLAN: PaintPlan = {
  key: 'taxi',
  width: 1.86,
  height: 1.9,
  rear: -2.3,
  front: 2.3,
  sill: TAXI_SILL,
  wheels: ARCHES,
  seams: {
    left: [
      [
        [0.88, 1.75],
        [0.88, 0.34],
        [-0.96, 0.34],
      ],
      [
        [-0.02, 1.75],
        [-0.02, 0.34],
      ],
      [
        [-1.02, 1.75],
        [-1.02, 0.72],
        [-0.96, 0.34],
      ],
      [...rounded(rectangle(-1.98, 0.76, -1.8, 0.92), 0.03, 3), [-1.97, 0.76]],
      [
        [1.86, 1.02],
        [1.98, 0.66],
        [2.2, 0.62],
      ],
      [
        [-2.02, 0.94],
        [-2.02, 0.56],
      ],
    ],
    rear: [
      [
        [-0.6, 1.06],
        [-0.6, 0.6],
        [-0.54, 0.56],
        [0.54, 0.56],
        [0.6, 0.6],
        [0.6, 1.06],
      ],
    ],
    front: [
      [
        [-0.66, 0.92],
        [0.66, 0.92],
      ],
    ],
    top: [
      [
        [-0.7, 1.02],
        [-0.62, 2.2],
      ],
      [
        [0.7, 1.02],
        [0.62, 2.2],
      ],
    ],
  },
  grime: 0.8,
};

const CABIN: CabinPlan = {
  key: 'taxi',
  halfWidth: 0.72,
  rear: -1.95,
  front: 0.95,
  decks: [[0.42, 1.74]],
  aisle: 0.34,
  rows: [0.62, 1.32],
  lining: 0x8d7c5a,
  ceiling: 0xcdbb92,
  upholstery: '#2f4d3b',
  lit: true,
  riders: 0,
};

const windows = (fine: boolean) => [
  ...SIDES.flatMap((side) =>
    (['driver', 'door', 'quarter'] as const).map((pane) => holeIn(TAXI_CABIN, flank(side), paneOf(pane, fine), 0.6))
  ),
  holeIn(TAXI_CABIN, 'front', paneOf('windscreen', fine), 0.4),
  holeIn(TAXI_CABIN, 'rear', paneOf('rear', fine), 1.6),
];

function bodywork(kit: CoachKit) {
  const { fine } = kit;
  const sheet = paintPlace(PLAN);
  kit.add(
    'paint',
    TAXI_BODY.skin({
      x: fine ? every(-0.6, 0.6, 0.2) : [-0.4, 0.4],
      y: fine ? [0.45, 0.62, 0.8, 0.88] : [0.8],
      z: [...wheelCuts(ARCHES, fine ? 14 : 8), ...(fine ? every(-0.8, 0.8, 0.4) : [0]), -1.9, 1.95, 2.02],
      curve: fine ? 4 : 2,
      hem: wheelHem(ARCHES, TAXI_SILL),
      hemTop: 0.88,
      hole: (face, a, b) => face === 'top' && Math.abs(a) < 0.8 && b > -1.88 && b < 0.86,
      sheet,
    })
  );
  kit.add(
    'paint',
    withHoles(
      TAXI_CABIN.skin({
        x: fine ? every(-0.6, 0.6, 0.2) : [-0.3, 0.3],
        y: fine ? every(1.06, 1.58, 0.13) : [1.2],
        z: fine ? every(-1.75, 0.75, 0.25) : [-1, -0.35, 0.3],
        curve: fine ? 4 : 2,
        sheet,
      }),
      windows(fine)
    )
  );
  kit.box('underside', [1.12, 0.12, 4.1], [0, 0.32, 0]);
  kit.box('underside', [1.7, 0.1, 1.86], [0, 0.3, 0.01]);
  kit.box('underside', [1.6, 0.12, 0.3], [0, 0.34, -2.02]);
}

function runningGear(kit: CoachKit, steer: number) {
  for (const side of SIDES) {
    for (const z of AXLES) {
      kit.well(side, z, WHEEL.radius, ARCH, 0.9, 0.56, TAXI_SILL);
      kit.wheel({
        side,
        at: [side * WHEEL.x, WHEEL.radius, z],
        radius: WHEEL.radius,
        width: WHEEL.width,
        rim: 'cabRim',
        steer: z > 0 ? steer : 0,
      });
      if (!kit.fine) continue;
      const lip = every(8, 172, 10.25).map((degrees): [number, number] => {
        const turn = THREE.MathUtils.degToRad(degrees);
        return [z + Math.cos(turn) * (ARCH + 0.006), WHEEL.radius + Math.sin(turn) * (ARCH + 0.006)];
      });
      kit.trim('plastic', TAXI_BODY.bead(flank(side), lip, 0.014, { sides: 5 }));
    }
    if (kit.fine) kit.box('rubber', [0.24, 0.26, 0.016], [side * 0.77, 0.27, -1.9], { turn: [0.1, 0, 0] });
  }
}

const CLUSTER = { x: 0.73, y: 0.78 };

function tail(kit: CoachKit) {
  const bumper = new Shell({
    width: 1.84,
    bottom: 0.33,
    top: 0.53,
    rear: -2.37,
    front: -1.95,
    round: [0.1, 0.05, 0.12],
    shape: (p) => {
      p.z += 0.13 * (p.x / 0.9) ** 2;
    },
  });
  kit.trim('plastic', bumper.skin({ x: kit.fine ? [-0.5, 0, 0.5] : [], y: [0.42], z: [], curve: kit.fine ? 3 : 1 }));
  for (const side of SIDES) {
    const place = TAXI_BODY.seat('rear', side * CLUSTER.x, CLUSTER.y);
    const on = (y: number, z: number) => place.clone().multiply(new THREE.Matrix4().makeTranslation(0, y, z));
    kit.trim('gloss', chamfered(0.19, 0.36, 0.06, 0.03), on(0, 0.012));
    const lens = (height: number) =>
      kit.fine ? chamfered(0.15, height, 0.04, 0.014) : new THREE.BoxGeometry(0.15, height, 0.04);
    kit.add('lamps', cell(lens(0.15), 'tail'), on(0.085, 0.034));
    kit.trim('amber', lens(0.08), on(-0.04, 0.034));
    kit.trim('clear', lens(0.06), on(-0.12, 0.034));
    if (kit.fine) {
      kit.add(
        'parts',
        cell(new THREE.PlaneGeometry(0.18, 0.045), 'tail'),
        bumper.seat('rear', side * 0.62, 0.43, 0.004)
      );
    }
  }
  const plate = TAXI_BODY.seat('rear', 0, 0.665);
  kit.trim('gloss', chamfered(0.6, 0.17, 0.03, 0.012), plate);
  if (!kit.fine) return;
  kit.trim('chrome', chamfered(0.34, 0.03, 0.05, 0.012), TAXI_BODY.seat('rear', 0, 0.785, 0.015));
  kit.trim('chrome', chamfered(0.2, 0.03, 0.035, 0.012), TAXI_BODY.seat('rear', 0, 0.86, 0.012));
  kit.add('parts', cell(new THREE.PlaneGeometry(0.12, 0.125), 'notice'), TAXI_BODY.seat('rear', -0.42, 0.86, 0.006));
  kit.add('lamps', cell(chamfered(0.34, 0.03, 0.03, 0.01), 'tail'), TAXI_CABIN.seat('rear', 0, 1.6, 0.005));
  kit.rod('steel', new THREE.Vector3(0.48, 0.27, -1.9), new THREE.Vector3(0.48, 0.25, -2.33), 0.034);
  kit.trim('underside', new THREE.CircleGeometry(0.026, 10).rotateY(Math.PI).translate(0.48, 0.25, -2.332));
}

function nose(kit: CoachKit) {
  const bumper = new Shell({
    width: 1.8,
    bottom: 0.33,
    top: 0.52,
    rear: 1.95,
    front: 2.36,
    round: [0.1, 0.05, 0.12],
    shape: (p) => {
      p.z -= 0.16 * (p.x / 0.9) ** 2;
    },
  });
  kit.trim('plastic', bumper.skin({ x: kit.fine ? [-0.5, 0, 0.5] : [], y: [0.42], z: [], curve: kit.fine ? 3 : 1 }));
  const grille = rounded(
    [
      [-0.3, 0.56],
      [0.3, 0.56],
      [0.36, 0.84],
      [-0.36, 0.84],
    ],
    0.05
  );
  kit.add('parts', cell(TAXI_BODY.patch('front', grille, 0.006), 'mesh'));
  kit.trim('chrome', TAXI_BODY.bead('front', grille, 0.018, { sides: kit.fine ? 6 : 3, closed: true, lift: 0.004 }));
  for (const side of SIDES) {
    kit.lamp(
      { layer: 'lamps', lens: 'headlamp', bezel: 'chrome', radius: 0.115 },
      TAXI_BODY.seat('front', side * 0.6, 0.75, 0.02)
    );
    kit.trim('amber', chamfered(0.09, 0.09, 0.03, 0.012), TAXI_BODY.seat('front', side * 0.6, 0.575, 0.006));
  }
  if (!kit.fine) return;
  for (const x of [-0.4, 0.28]) {
    const wiper = (from: Outline[number], to: Outline[number]) =>
      kit.rod('gloss', TAXI_CABIN.at('front', ...from, 0.012), TAXI_CABIN.at('front', ...to, 0.012), 0.007);
    wiper([x, 1.08], [x + 0.36, 1.3]);
  }
}

function sides(kit: CoachKit) {
  for (const side of SIDES) {
    const face = flank(side);
    kit.trim(
      'plastic',
      TAXI_BODY.bead(
        face,
        kit.fine
          ? every(-0.9, 0.9, 0.3).map((z): [number, number] => [z, 0.3])
          : [
              [-0.94, 0.3],
              [0.94, 0.3],
            ],
        0.03,
        { sides: 4 }
      )
    );
    if (kit.fine) {
      const waist = every(-2.05, 1.95, 0.25).map((z): [number, number] => [z, 0.955]);
      kit.trim('chrome', TAXI_BODY.bead(face, waist, 0.009, { sides: 4 }));
      kit.trim('amber', chamfered(0.07, 0.035, 0.02, 0.008), TAXI_BODY.seat(face, 1.92, 0.8, 0.004));
    }
    for (const z of [0.12, -0.9]) {
      const bar = TAXI_BODY.seat(face, z, 0.87, 0.022);
      kit.trim('chrome', kit.fine ? chamfered(0.17, 0.028, 0.03, 0.01) : new THREE.BoxGeometry(0.17, 0.028, 0.03), bar);
      if (kit.fine) kit.trim('gloss', new THREE.PlaneGeometry(0.21, 0.07), TAXI_BODY.seat(face, z, 0.87, 0.003));
    }
    const root = TAXI_CABIN.at(face, 0.72, 1.06);
    const mirror = root.clone().add(new THREE.Vector3(side * 0.15, 0.09, 0.03));
    if (kit.fine) kit.rod('gloss', root, mirror, 0.014);
    kit.box('gloss', [0.17, 0.13, 0.08], [mirror.x, mirror.y, mirror.z], { round: 0.03 });
    kit.trim(
      'chrome',
      new THREE.PlaneGeometry(0.145, 0.105).rotateY(Math.PI).translate(mirror.x, mirror.y, mirror.z - 0.042)
    );
  }
}

function glazing(kit: CoachKit) {
  const glazier = new Glazier(kit, CABIN);
  for (const side of SIDES)
    for (const pane of ['driver', 'door', 'quarter'] as const)
      glazier.pane(TAXI_CABIN, flank(side), paneOf(pane, kit.fine));
  glazier.pane(TAXI_CABIN, 'front', paneOf('windscreen', kit.fine), 0.016);
  glazier.pane(TAXI_CABIN, 'rear', paneOf('rear', kit.fine), 0.016);
}

function roofSign(kit: CoachKit) {
  const [y, z] = [1.895, -0.12];
  kit.box('gloss', [0.86, 0.06, 0.24], [0, 1.82, z], { round: 0.02 });
  kit.box('plate', [0.8, 0.16, 0.17], [0, y, z], { round: 0.04, layer: 'lamps' });
  for (const turn of [0, Math.PI]) {
    const face = new THREE.PlaneGeometry(0.72, 0.13).translate(0, 0, 0.0865).rotateY(turn).translate(0, y, z);
    kit.add('lamps', cell(face, 'roofSign'));
  }
  if (kit.fine) kit.rod('gloss', new THREE.Vector3(0.5, 1.72, 0.32), new THREE.Vector3(0.52, 2.0, 0.12), 0.005);
}

/** Without those of the doors: `hangDoors` makes them, to open with the leaves. */
const panesAround = () => [
  ...SIDES.flatMap((side) =>
    (['driver', 'quarter'] as const).map((pane) => TAXI_CABIN.patch(flank(side), paneOf(pane), 0.004))
  ),
  TAXI_CABIN.patch('front', paneOf('windscreen'), 0.004),
  TAXI_CABIN.patch('rear', paneOf('rear'), 0.004),
];

const CHASSIS: Chassis = {
  width: 1.8,
  length: 4.5,
  wheels: SIDES.flatMap((side) => AXLES.map((z) => ({ x: side * WHEEL.x, z }))),
  tail: { y: 0.8, z: -2.4 },
  plate: { place: TAXI_BODY.seat('rear', 0, 0.665, 0.017), height: 0.12 },
};

/** Must be wider than the bodywork, or somebody beside a door is within the click box. */
const SOLIDS: Entrance['solids'] = [
  block(-1.05, 0, 0, 1.05, 1.8, 2.35),
  block(-1.05, 0, -2.35, 1.05, 1.8, -1.6),
  block(0.82, 0, -1.7, 1.05, 1.8, 0.1),
  block(-0.82, 0, -1.7, -1.05, 1.8, 0.1),
];
const ROOF = block(-0.9, 0, -2.1, 0.9, 1.8, 1);

export function createTaxi(
  targetNodeId: number,
  { body = TAXI_YELLOW, hover = 0xffb020 }: TaxiPaint = {},
  fine = true
): VehicleHandle {
  const group = new THREE.Group();
  group.name = `taxi-${targetNodeId}`;
  const paint = coachPaint(body, 0.1, PLAN, fine);
  const lamps = lampsMat(fine, 1.7, 0.35);
  const parts = partsMat(fine);
  const glass = dissolving(cabinGlass(CABIN, fine), TAXI_VIEW);
  const steer = [0, 0.3, 0, -0.24][targetNodeId % 4];
  dress(
    group,
    coachwork(`taxi${steer}`, fine, (kit) => {
      bodywork(kit);
      runningGear(kit, steer);
      tail(kit);
      nose(kit);
      sides(kit);
      glazing(kit);
      roofSign(kit);
    }),
    { paint, parts, lamps, glass }
  );
  const hit = hitBox(group, [2.4, 2, 4.8], 1);
  const handle = makeHandle(
    group,
    hit,
    'taxi',
    targetNodeId,
    { tint: [paint], tintColor: hover, glow: [lamps] },
    { rideOffsetY: 1.15, rideForwardLocal: new THREE.Vector3(0, 0, 1) }
  );
  handle.chassis = CHASSIS;
  const spot = paintPlace(PLAN)('left', -0.5, 0.62);
  const doors = hangDoors({ group, cabin: CABIN, glass, paint, spot, parts, fine });
  const { inside, roll } = furnished(taxiInterior, fine, doors.painted);
  const meter = taxiMeter(taxiInterior.reach, METER);
  const panes = new CloseUp(taxiInterior.reach, () => [clearPanes(panesAround())]);
  group.add(inside, meter.inside, panes, sampleOfGlass());
  handle.entrance = { ...doors.entrance, solids: SOLIDS, roof: ROOF };
  handle.room = {
    ...TAXI_ROOM,
    solids: [...TAXI_ROOM.solids, ...doors.gates, ...doors.leaves],
    gates: doors.gates,
    doors: doors.doors,
    roll: (metres) => {
      roll(metres);
      doors.roll(metres);
      meter.charge(metres);
    },
  };
  return handle;
}
