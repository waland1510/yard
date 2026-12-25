import * as THREE from 'three';
import { nodeDisplayName } from '../core/map-data';
import type { ThemeName } from '../core/theme-registry';
import { addLettering, type Chassis, dress, hitBox } from './vehicle-assembly';
import { type Cell, cell, lampsMat, letters, partsMat, type Swatch, saloonMat } from './vehicle-atlas';
import { type CoachKit, chamfered, coachwork } from './vehicle-coach';
import { eveningLamp, makeHandle, type VehicleHandle } from './vehicle-kit';
import { coachPaint, type PaintPlan, paintPlace } from './vehicle-paint';
import { every, type Outline, rectangle, rounded, Shell, type ShellFace, wheelCuts, wheelHem } from './vehicle-shell';
import { type CabinPlan, cabinGlass, Glazier } from './vehicle-windows';

interface BusPaint {
  body?: number;
  hover?: number;
  /** The world whose name for the stop goes on the blind. */
  names?: ThemeName;
}

const BUS_RED = 0xc02f2f;
const SIDES = [1, -1] as const;
const FLANKS: readonly ShellFace[] = ['left', 'right'];
const STOREY = 1.56;
const SILL = 0.36;
const REAR = -3.98;
const FRONT = 4.06;
const WHEEL = { radius: 0.5, width: 0.3, x: 1.04 };
const ARCHES = [2.62, -2.08].map((z) => ({ z, y: WHEEL.radius, radius: 0.6 }));
const DOORWAY = { inner: 0.16, front: -2.98, step: 0.42, head: 2.14 };
const { clamp } = THREE.MathUtils;

const flank = (side: 1 | -1) => (side === 1 ? 'left' : 'right');

export interface BusDesign {
  key: string;
  decks: 2 | 3;
  colour: number;
  metalness: number;
  tint: number;
  trim: Swatch;
  bright: Swatch;
  rim: Cell;
  boards: readonly [left: Cell, right: Cell];
  boardReach: number;
  blind?: { cell: Cell; height: number };
  grime: number;
  names?: ThemeName;
}

function busShell(decks: 2 | 3): Shell {
  const top = 4.2 + (decks - 2) * STOREY;
  const waist = 2.2;
  return new Shell({
    width: 2.44,
    bottom: SILL,
    top,
    rear: REAR,
    front: FRONT,
    round: [0.34, 0.36, 0.34],
    shape: (p) => {
      const upper = clamp((p.y - waist) / (top - waist), 0, 1);
      const skirt = clamp((0.9 - p.y) / 0.54, 0, 1);
      p.x *= 1 - 0.045 * upper ** 2 - 0.02 * skirt ** 2;
      const across = (p.x / 1.22) ** 2;
      p.z -= (0.26 * upper ** 1.4 + 0.05 * across) * clamp((p.z - 2.9) / 0.8, 0, 1);
      p.z += (0.2 * upper ** 2 + 0.04 * across) * clamp((-p.z - 2.9) / 0.8, 0, 1);
      p.y += 0.06 * (1 - across) * clamp((p.y - top + 0.5) / 0.5, 0, 1);
    },
  });
}

export const BUS_BODY = busShell(2);

const LOWER_PANES = every(-2.74, 1.5, 1.06).map((z) => [z, z + 0.96] as const);
const UPPER_PANES = every(-3.58, 2.78, 1.06).map((z) => [z, z + 0.96] as const);
const LOWER_LIGHT = [1.36, 2.04] as const;
const UPPER_LIGHT = [2.92, 3.56] as const;

export const BUS_FLANK_PANES: readonly Outline[] = [
  ...LOWER_PANES.map(([from, to]) => rectangle(from, LOWER_LIGHT[0], to, LOWER_LIGHT[1])),
  ...UPPER_PANES.map(([from, to]) => rectangle(from, UPPER_LIGHT[0], to, UPPER_LIGHT[1])),
];

function planOf({ key, decks, grime }: BusDesign): PaintPlan {
  const top = 4.3 + (decks - 2) * STOREY;
  const upright = (z: number, from: number, to: number): Outline => [
    [z, from],
    [z, to],
  ];
  return {
    key,
    width: 2.44,
    height: top,
    rear: REAR,
    front: FRONT,
    sill: SILL,
    wheels: ARCHES,
    seams: {
      left: [
        ...every(-2.79, 2.51, 1.06).map((z) => upright(z, SILL, 1.3)),
        [
          [-3.98, 2.88],
          [4.06, 2.88],
        ],
        [
          [-2.98, 1.02],
          [2.55, 1.02],
        ],
        upright(3.58, SILL, 2.1),
        ...every(-2.52, 2.78, 2.12).map((z) => upright(z, 3.62, top)),
      ],
      rear: [
        [
          [-0.9, 2.86],
          [-0.9, 3.64],
          [0.9, 3.64],
          [0.9, 2.86],
          [-0.9, 2.86],
        ],
        [
          [-1.12, 1.24],
          [0.12, 1.24],
        ],
        [
          [-0.92, 0.94],
          [-0.92, SILL],
        ],
      ],
      front: [
        [
          [-0.9, 1.2],
          [0.9, 1.2],
        ],
      ],
      top: every(-2.52, 2.78, 1.06).map(
        (z): Outline => [
          [-1.2, z],
          [1.2, z],
        ]
      ),
    },
    grime,
  };
}

function cabinOf({ key, decks }: BusDesign): CabinPlan {
  return {
    key,
    halfWidth: 1.14,
    rear: -3.8,
    front: 3.85,
    decks: Array.from({ length: decks }, (_, i): [number, number] => [0.64 + i * STOREY, 2.12 + i * STOREY]),
    aisle: 0.66,
    rows: [0.75, 0.86],
    lining: 0xd9c08e,
    ceiling: 0xf6ead0,
    upholstery: '#7d2a30',
    lit: true,
    riders: 0.42,
  };
}

function bodywork(kit: CoachKit, shell: Shell, design: BusDesign) {
  const { fine } = kit;
  const { inner, front, head } = DOORWAY;
  const storeys = Array.from({ length: design.decks - 1 }, (_, i) => i * STOREY);
  kit.add(
    'paint',
    shell.skin({
      x: fine ? [-0.6, -0.2, inner, 0.55] : [inner],
      y: [head, ...(fine ? [0.7, 1.12, 1.6, ...storeys.flatMap((up) => [2.6 + up, 3.05 + up, 3.5 + up])] : [3.2])],
      z: [...wheelCuts(ARCHES, fine ? 14 : 6), front, ...(fine ? [-0.5, 0.7, -3.3, 3.4] : [])],
      curve: fine ? 5 : 2,
      hem: wheelHem(ARCHES, SILL),
      hemTop: 1.12,
      hole: (face, a, b) => b < head && ((face === 'rear' && a > inner) || (face === 'left' && a < front)),
      sheet: paintPlace(planOf(design)),
    })
  );
  kit.box('underside', [1.3, 0.14, 6.7], [0, 0.42, 0.5]);
  kit.box('underside', [2.3, 0.1, 3.2], [0, 0.42, 0.27]);
}

function runningGear(kit: CoachKit, shell: Shell, { rim }: BusDesign, steer: number) {
  for (const side of SIDES) {
    for (const { z, y, radius } of ARCHES) {
      kit.well(side, z, y, radius, 1.19, 0.72, SILL);
      kit.wheel({
        side,
        at: [side * WHEEL.x, y, z],
        radius: WHEEL.radius,
        width: WHEEL.width,
        rim,
        rimShare: 0.6,
        steer: z > 0 ? steer : 0,
      });
      if (!kit.fine) continue;
      const lip = every(14, 166, 9.5).map((degrees): [number, number] => {
        const turn = THREE.MathUtils.degToRad(degrees);
        return [z + Math.cos(turn) * (radius + 0.008), y + Math.sin(turn) * (radius + 0.008)];
      });
      kit.trim('gloss', shell.bead(flank(side), lip, 0.016, { sides: 4 }));
    }
    if (kit.fine) kit.box('rubber', [0.34, 0.34, 0.02], [side * 1.0, 0.36, -2.74]);
  }
}

function mouldings(kit: CoachKit, shell: Shell, { decks, trim, boards, boardReach }: BusDesign) {
  const { fine } = kit;
  for (let deck = 0; deck < decks - 1; deck++) {
    kit.trim(trim, shell.belt(2.24 + deck * STOREY, 0.04, { sides: fine ? 6 : 4, curve: fine ? 3 : 1 }));
  }
  FLANKS.forEach((face, i) => {
    const board = rectangle(0.05 - boardReach, 2.36, 0.05 + boardReach, 2.78);
    kit.add('parts', cell(shell.patch(face, board, 0.012, 1), boards[i]));
    if (fine) kit.trim('steel', shell.bead(face, rounded(board, 0.01, 1, 9), 0.014, { sides: 4, closed: true }));
  });
  if (!fine) return;
  for (const face of FLANKS) {
    const from = face === 'left' ? DOORWAY.front : -3.6;
    for (const [y, radius] of [
      [1.27, 0.014],
      [0.42, 0.02],
    ]) {
      if (y > 1)
        kit.trim(
          trim,
          shell.bead(
            face,
            [
              [from, y],
              [0, y],
              [3.56, y],
            ],
            radius,
            { sides: 4 }
          )
        );
      else
        kit.trim(
          'rubber',
          shell.bead(
            face,
            [
              [-1.44, y],
              [1.98, y],
            ],
            radius,
            { sides: 4 }
          )
        );
    }
  }
}

function glazing(kit: CoachKit, shell: Shell, design: BusDesign) {
  const { fine } = kit;
  const glazier = new Glazier(kit, cabinOf(design));
  const cut = (box: Outline) => rounded(box, 0.07, fine ? 3 : 2, 0.7);
  const seal = 0.013;
  const pane = (face: ShellFace, a0: number, b0: number, a1: number, b1: number) =>
    glazier.pane(shell, face, cut(rectangle(a0, b0, a1, b1)), seal, 1);
  for (const face of FLANKS) {
    LOWER_PANES.forEach(([from, to]) => pane(face, from, LOWER_LIGHT[0], to, LOWER_LIGHT[1]));
    pane(face, 2.62, 1.36, 3.5, 2.04);
    for (let deck = 1; deck < design.decks; deck++) {
      const up = (deck - 1) * STOREY;
      UPPER_PANES.forEach(([from, to], i) => {
        pane(face, from, UPPER_LIGHT[0] + up, to, UPPER_LIGHT[1] + up);
        if (fine && i % 2 === 1) {
          const vent = UPPER_LIGHT[1] + up - 0.19;
          kit.trim(
            'steel',
            shell.bead(
              face,
              [
                [from + 0.03, vent],
                [to - 0.03, vent],
              ],
              0.012,
              { sides: 4, lift: 0.006 }
            )
          );
        }
      });
    }
  }
  for (const [from, to] of [
    [-0.86, -0.035],
    [0.035, 0.86],
  ]) {
    pane('front', from, 1.34, to, 2.06);
    for (let deck = 1; deck < design.decks; deck++) {
      const up = (deck - 1) * STOREY;
      pane('front', from, 2.92 + up, to, 3.56 + up);
      pane('rear', from * 0.95, 2.94 + up, to * 0.95, 3.54 + up);
    }
  }
  const { inner, front, step } = DOORWAY;
  glazier.sheet(
    new THREE.PlaneGeometry(1.16 - inner, 1.5),
    false,
    new THREE.Matrix4().makeRotationY(Math.PI).setPosition((1.16 + inner) / 2, step + 0.2 + 0.75, front + 0.01)
  );
}

function platform(kit: CoachKit, { bright }: BusDesign) {
  const { fine } = kit;
  const { inner, front, step, head } = DOORWAY;
  const layer = 'saloon' as const;
  const depth = front - REAR;
  const middle = (front + REAR) / 2;
  kit.add(
    'parts',
    cell(new THREE.PlaneGeometry(1.0, depth - 0.1).rotateX(-Math.PI / 2), 'treadPlate'),
    new THREE.Matrix4().setPosition(0.66, step, middle + 0.06)
  );
  kit.box('rubber', [1.0, 0.09, depth - 0.1], [0.66, step - 0.05, middle + 0.06], { round: 0.03 });
  kit.box(bright, [0.96, 0.035, 0.02], [0.66, step - 0.01, REAR + 0.105]);
  kit.box('floor', [1.0, 0.24, 0.04], [0.66, step + 0.1, front - 0.01], { layer });
  kit.box(bright, [1.0, 0.03, 0.05], [0.66, step + 0.215, front - 0.03]);
  kit.box('ceiling', [2.2, 0.04, depth - 0.1], [0.06, head + 0.1, middle + 0.03], { layer });
  kit.box('lining', [1.3, 1.9, 0.04], [-0.5, step + 0.9, front - 0.02], { layer });
  kit.box('lining', [0.04, 1.9, depth - 0.45], [-1.1, step + 0.9, middle + 0.17], { layer });
  kit.box('lining', [1.02, 1.9, 0.03], [-0.38, step + 0.9, REAR + 0.13], { layer });
  const rise = 0.27;
  for (let i = 0; i < 6; i++) {
    const [x, y] = [inner - 0.02 - i * 0.2, step + (i + 1) * rise];
    kit.box('floor', [0.03, rise, 0.62], [x, y - rise / 2, -3.42], { layer });
    kit.box('seat', [0.21, 0.03, 0.62], [x - 0.1, y - 0.015, -3.42], { layer });
    kit.box(bright, [0.03, 0.032, 0.62], [x + 0.008, y - 0.014, -3.42], { layer });
  }
  kit.box('red', [0.05, 0.85, 0.3], [inner - 0.02, step + 0.42, front - 0.16], { layer });
  const post = (x: number, z: number, from: number, to: number) =>
    kit.rod(bright, new THREE.Vector3(x, from, z), new THREE.Vector3(x, to, z), 0.02, layer);
  post(1.0, -3.8, step, head + 0.1);
  if (!fine) return;
  post(0.62, front - 0.05, step + 0.2, head + 0.1);
  kit.rod(
    bright,
    new THREE.Vector3(inner + 0.03, step + 0.95, -3.76),
    new THREE.Vector3(inner - 0.9, step + 2.0, -3.76),
    0.018,
    layer
  );
  kit.add(
    layer,
    cell(new THREE.PlaneGeometry(0.24, 0.25), 'notice'),
    new THREE.Matrix4().makeRotationY(Math.PI).setPosition(-0.1, step + 1.5, front - 0.045)
  );
}

function lampCluster(kit: CoachKit, shell: Shell, x: number) {
  const on = (y: number, lift: number) => shell.seat('rear', x, y, lift);
  kit.trim('gloss', chamfered(0.17, 0.5, 0.04, 0.02), on(0.86, 0.012));
  kit.lamp({ layer: 'lamps', lens: 'tail', bezel: 'chrome', radius: 0.062 }, on(1.01, 0.045));
  kit.lamp({ layer: 'parts', lens: 'amber', bezel: 'chrome', radius: 0.05 }, on(0.85, 0.045));
  kit.lamp({ layer: 'parts', lens: 'clear', bezel: 'chrome', radius: 0.042 }, on(0.71, 0.045));
}

const PLATE = { x: -0.5, y: 0.62 };
const ROUTE = { x: 0.58, y: 2.58, height: 0.32 };
const STOP = { x: -0.31, height: 0.21, room: 1 };
const blindRow = (from: number, to: number, height: number) =>
  rectangle(from, ROUTE.y - height / 2, to, ROUTE.y + height / 2);

function tail(kit: CoachKit, shell: Shell, { decks, blind }: BusDesign) {
  const { fine } = kit;
  lampCluster(kit, shell, -0.94);
  lampCluster(kit, shell, -0.05);
  kit.trim('gloss', chamfered(0.62, 0.17, 0.03, 0.012), shell.seat('rear', PLATE.x, PLATE.y, 0.004));
  kit.add('parts', cell(shell.patch('rear', rectangle(-0.82, 1.34, -0.16, 1.76), 0.01, 1), 'rearAdvert'));
  kit.trim('gloss', shell.patch('rear', rounded(rectangle(-0.92, 2.36, 0.92, 2.8), 0.04, 2, 0.5), 0.014, 1));
  if (blind) kit.add('lamps', cell(shell.patch('rear', blindRow(-0.84, 0.22, blind.height), 0.02, 1), blind.cell));
  if (!fine) return;
  kit.add('parts', cell(shell.patch('rear', rectangle(-0.76, 1.0, -0.24, 1.2), 0.008, 1), 'louvre'));
  kit.trim(
    'steel',
    shell.bead('rear', rounded(rectangle(-0.82, 1.34, -0.16, 1.76), 0.01, 1, 9), 0.012, { sides: 4, closed: true })
  );
  kit.trim('chrome', chamfered(0.36, 0.03, 0.05, 0.012), shell.seat('rear', PLATE.x, PLATE.y + 0.12, 0.02));
  kit.trim('chrome', chamfered(0.16, 0.035, 0.04, 0.012), shell.seat('rear', 0, 3.0 + (decks - 2) * STOREY, 0.02));
  const rail: Outline = [
    [DOORWAY.inner, SILL],
    [DOORWAY.inner, 1.2],
    [DOORWAY.inner, DOORWAY.head],
    ...every(0.3, 1.22, 0.115).map((x): [number, number] => [x, DOORWAY.head]),
  ];
  kit.trim('cream', shell.bead('rear', rail, 0.018, { sides: 5 }));
  const head = every(REAR, DOORWAY.front, 0.1).map((z): [number, number] => [z, DOORWAY.head]);
  kit.trim('cream', shell.bead('left', [...head, [DOORWAY.front, 1.2], [DOORWAY.front, SILL]], 0.018, { sides: 5 }));
  for (const side of SIDES) {
    const marker = shell.seat('rear', side * 0.8, 3.78 + (decks - 2) * STOREY, 0.02);
    kit.lamp({ layer: 'lamps', lens: 'tail', bezel: 'chrome', radius: 0.035 }, marker);
  }
  kit.rod('steel', new THREE.Vector3(-0.8, 0.34, -3.4), new THREE.Vector3(-0.8, 0.32, -4.0), 0.04);
}

function nose(kit: CoachKit, shell: Shell, { trim, bright, blind }: BusDesign) {
  const { fine } = kit;
  const grille = rounded(rectangle(-0.3, 0.56, 0.3, 1.14), 0.1, 3, 0.4);
  kit.add('parts', cell(shell.patch('front', grille, 0.02), 'mesh'));
  kit.trim(bright, shell.bead('front', grille, 0.028, { sides: fine ? 6 : 3, closed: true, lift: 0.012 }));
  for (const side of SIDES) {
    kit.lamp(
      { layer: 'lamps', lens: 'headlamp', bezel: bright, radius: 0.13 },
      shell.seat('front', side * 0.7, 0.86, 0.03)
    );
    if (!fine) continue;
    kit.lamp(
      { layer: 'parts', lens: 'amber', bezel: bright, radius: 0.05 },
      shell.seat('front', side * 0.7, 0.62, 0.02)
    );
    kit.rod('gloss', shell.at('front', side * 0.1, 1.38, 0.02), shell.at('front', side * 0.5, 1.86, 0.02), 0.01);
    const root = shell.at(flank(side), 3.5, 1.96);
    const mirror = root.clone().add(new THREE.Vector3(side * 0.16, 0, 0.2));
    kit.rod('gloss', root, mirror, 0.012);
    kit.box('gloss', [0.13, 0.24, 0.04], [mirror.x, mirror.y, mirror.z], { round: 0.02 });
    kit.trim(
      'chrome',
      new THREE.PlaneGeometry(0.11, 0.21).rotateY(Math.PI).translate(mirror.x, mirror.y, mirror.z - 0.022)
    );
  }
  kit.trim(
    trim,
    shell.bead(
      'front',
      [
        [-0.95, 0.46],
        [0, 0.46],
        [0.95, 0.46],
      ],
      0.05,
      { sides: 5, lift: 0.03 }
    )
  );
  kit.trim('gloss', shell.patch('front', rounded(rectangle(-0.92, 2.36, 0.92, 2.8), 0.04, 2, 0.5), 0.014, 1));
  if (blind) kit.add('lamps', cell(shell.patch('front', blindRow(-0.22, 0.84, blind.height), 0.02, 1), blind.cell));
}

export const BUS_CHASSIS: Chassis = {
  width: 2.4,
  length: 8,
  wheels: SIDES.flatMap((side) => ARCHES.map(({ z }) => ({ x: side * WHEEL.x, z }))),
  tail: { y: 0.95, z: REAR - 0.15 },
  plate: { place: BUS_BODY.seat('rear', PLATE.x, PLATE.y, 0.021), height: 0.12 },
};

export function buildBus(targetNodeId: number, design: BusDesign, fine: boolean) {
  const group = new THREE.Group();
  group.name = `bus-${targetNodeId}`;
  const shell = design.decks === 2 ? BUS_BODY : busShell(design.decks);
  const paint = coachPaint(design.colour, design.metalness, planOf(design), fine);
  const lamps = lampsMat(fine, 1.5, 0.35);
  const glass = cabinGlass(cabinOf(design), fine);
  const steer = targetNodeId % 3 === 0 ? 0.2 : 0;
  dress(
    group,
    coachwork(`${design.key}${steer}`, fine, (kit) => {
      bodywork(kit, shell, design);
      runningGear(kit, shell, design, steer);
      mouldings(kit, shell, design);
      glazing(kit, shell, design);
      platform(kit, design);
      tail(kit, shell, design);
      nose(kit, shell, design);
    }),
    { paint, parts: partsMat(fine), lamps, saloon: saloonMat(fine), glass }
  );
  const board = group.getObjectByName('lamps');
  if (board instanceof THREE.Mesh) {
    for (const [face, side] of [
      ['rear', 1],
      ['front', -1],
    ] as const) {
      const seat = (x: number) => shell.seat(face, side * x, ROUTE.y, 0.024);
      const alone = !design.blind && !fine;
      addLettering(group, board, letters(String(targetNodeId), ROUTE.height, 'route'), seat(alone ? -0.5 : ROUTE.x));
      if (design.blind || alone) continue;
      const stop = nodeDisplayName(targetNodeId, design.names ?? 'classic')
        .toUpperCase()
        .replaceAll("'", '’');
      addLettering(group, board, letters(stop, STOP.height, 'stop', STOP.room), seat(STOP.x));
    }
  }
  eveningLamp(group, { colour: 0xffc27a, intensity: 0.05, reach: 3.4, size: 0.5 }, { x: 0.8, y: 1.9, z: REAR - 0.1 });
  return { group, paint, lamps };
}

const LONDON: BusDesign = {
  key: 'bus',
  decks: 2,
  colour: BUS_RED,
  metalness: 0.1,
  tint: 0xff5a4a,
  trim: 'cream',
  bright: 'chrome',
  rim: 'busRim',
  boards: ['sideAdvert', 'sideAdvertTwo'],
  boardReach: 2.3,
  grime: 0.75,
};

export function createBus(
  targetNodeId: number,
  { body = LONDON.colour, hover = LONDON.tint, names }: BusPaint = {},
  fine = true
): VehicleHandle {
  const { group, paint, lamps } = buildBus(targetNodeId, { ...LONDON, colour: body, names }, fine);
  const handle = makeHandle(
    group,
    hitBox(group, [2.8, 4.5, 8.3], 2.25),
    'bus',
    targetNodeId,
    { tint: [paint], tintColor: hover, glow: [lamps] },
    { rideOffsetY: 1.7, rideForwardLocal: new THREE.Vector3(0, 0, 1) }
  );
  handle.chassis = BUS_CHASSIS;
  return handle;
}
