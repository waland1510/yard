import * as THREE from 'three';
import { nodeDisplayName } from '../core/map-data';
import {
  CAB_PANE,
  DOORWAY,
  END_PANES,
  FRONT,
  LOWER_LIGHT,
  LOWER_PANES,
  POLES,
  REAR,
  SILL,
  STAIR,
  STOREY,
  TREADS,
  UPPER_LIGHT,
  UPPER_PANES,
} from './bus-plan';
import { BUS_BODY, busShell, endLining, sheetOver } from './bus-shell';
import { furnished, type Interior } from './interior';
import { BUS_ROOM, busInterior } from './room-bus';
import { addLettering, type Chassis, dress, hitBox, nearby } from './vehicle-assembly';
import { type Cell, cell, lampsMat, letters, partsMat, type Swatch, saloonMat, swatch } from './vehicle-atlas';
import { type CoachKit, chamfered, coachwork } from './vehicle-coach';
import { block, type Entrance, eveningLamp, makeHandle, type Room, type VehicleHandle } from './vehicle-kit';
import { coachPaint, type PaintPlan, paintPlace } from './vehicle-paint';
import { type Print, printed, printsMat } from './vehicle-prints';
import {
  every,
  type Outline,
  rectangle,
  rounded,
  type Shell,
  type ShellFace,
  wheelCuts,
  wheelHem,
} from './vehicle-shell';
import { type CabinPlan, cabinGlass, Glazier } from './vehicle-windows';

export { BUS_BODY };

interface BusPaint {
  body?: number;
  hover?: number;
}

const BUS_RED = 0xc02f2f;
const SIDES = [1, -1] as const;
const FLANKS: readonly ShellFace[] = ['left', 'right'];
const WHEEL = { radius: 0.5, width: 0.3, x: 1.04 };
const ARCHES = [2.62, -2.08].map((z) => ({ z, y: WHEEL.radius, radius: 0.6 }));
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
  wooden?: boolean;
  cabin?: Partial<CabinPlan>;
  saloon?: { interior: Interior; room: Room };
}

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

function cabinOf({ key, decks, cabin }: BusDesign): CabinPlan {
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
    ...cabin,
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
  kit.box('underside', [1.3, 0.1, 6.7], [0, 0.35, 0.5]);
  kit.box('underside', [2.3, 0.06, 3.2], [0, 0.37, 0.27]);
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
    pane(face, CAB_PANE[0], LOWER_LIGHT[0], CAB_PANE[1], LOWER_LIGHT[1]);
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
  for (const [from, to] of END_PANES) {
    pane('front', from, 1.34, to, 2.06);
    for (let deck = 1; deck < design.decks; deck++) {
      const up = (deck - 1) * STOREY;
      pane('front', from, 2.92 + up, to, 3.56 + up);
      pane('rear', from * 0.95, 2.94 + up, to * 0.95, 3.54 + up);
    }
  }
}

function painted(kit: CoachKit, design: BusDesign) {
  const { inner, front, step } = DOORWAY;
  const glazier = new Glazier(kit, cabinOf(design));
  const facing = new THREE.Matrix4().makeRotationY(Math.PI);
  glazier.sheet(
    new THREE.PlaneGeometry(1.16 - inner, 1.5),
    false,
    facing.clone().setPosition((1.16 + inner) / 2, step + 0.2 + 0.75, front + 0.01)
  );
  kit.box('floor', [1.0, 0.24, 0.04], [0.66, step + 0.1, front - 0.01], { layer: 'saloon' });
  if (!kit.fine) return;
  const riser = printed(new THREE.PlaneGeometry(1, 0.2), 'riser');
  kit.add('prints', riser.rotateY(Math.PI).translate(0.66, step + 0.1, front - 0.033));
  kit.box(design.bright, [1.0, 0.03, 0.05], [0.66, step + 0.215, front - 0.03]);
  const { count, rise, top } = STAIR;
  const landing = step + count * rise + 0.19;
  kit.box('floor', [0.92, 0.2, 0.03], [-0.65, landing - 0.09, front - 0.025], { layer: 'saloon' });
  glazier.sheet(
    new THREE.PlaneGeometry(0.9, top - landing),
    false,
    facing.clone().setPosition(-0.65, (top + landing) / 2, front - 0.005)
  );
}

/** A hair over the ceiling of the platform, so that no slit is left above it. */
const STAIR_FOOT = DOORWAY.head + 0.082;

const liningOf = ({ wooden }: BusDesign) =>
  wooden ? ({ sides: 'leather', above: 'wood' } as const) : ({ sides: 'lining', above: 'ceiling' } as const);

const BACK = { turn: 0.98, side: 1.08, until: -3.6, inner: DOORWAY.inner - 0.01 };
const BACK_TURN = [1, 2 / 3, 1 / 3, 0].map((share) => -(BACK.turn + share));

const backOf = (shell: Shell) =>
  endLining({
    shell,
    face: 'rear',
    side: () => BACK.side,
    until: BACK.until,
    turn: BACK.turn,
    thick: (y) => THREE.MathUtils.mapLinear(clamp(y, STAIR_FOOT, STAIR.top), STAIR_FOOT, STAIR.top, 0.135, 0.05),
  });

function platform(kit: CoachKit, shell: Shell, design: BusDesign) {
  const { fine } = kit;
  const { bright, wooden } = design;
  const { sides, above } = liningOf(design);
  const { inner, front, step, head } = DOORWAY;
  const layer = 'saloon' as const;
  const depth = front - REAR;
  const middle = (front + REAR) / 2;
  kit.box('rubber', [1.0, 0.09, depth - 0.1], [0.66, step - 0.05, middle + 0.06], { round: 0.03 });
  kit.box(bright, [0.96, 0.035, 0.02], [0.66, step - 0.01, REAR + 0.105]);
  const [foot, floorAbove] = [step - 0.05, step + STAIR.count * STAIR.rise + 0.195];
  kit.box(sides, [1.3, floorAbove - foot, 0.04], [-0.5, (floorAbove + foot) / 2, front - 0.02], { layer });
  const back = backOf(shell);
  const low = [foot, STAIR_FOOT];
  kit.add(
    layer,
    swatch(sheetOver([...BACK_TURN, STAIR.well, BACK.inner].map((column) => low.map((y) => back(column, y))))(), sides)
  );
  const flank = front - BACK.until;
  kit.box(sides, [0.04, low[1] - low[0], flank], [-BACK.side - 0.02, (low[0] + low[1]) / 2, front - flank / 2], {
    layer,
  });
  canopy(kit, shell, above);
  const roof = head + 0.08;
  for (const [x, wide] of [
    [inner + 0.012, 0.05],
    [1.155, 0.085],
  ])
    kit.box('wood', [wide, roof - step, 0.07], [x, (roof + step) / 2, front - 0.02], { round: 0.012, layer });
  kit.box('wood', [1.0, 0.11, 0.06], [0.65, roof - 0.05, front - 0.015], { round: 0.012, layer });
  if (fine) {
    platformTrim(kit, shell, design);
    return;
  }
  kit.add(
    'parts',
    cell(new THREE.PlaneGeometry(1.0, depth - 0.1).rotateX(-Math.PI / 2), 'treadPlate'),
    new THREE.Matrix4().setPosition(0.66, step, middle + 0.06)
  );
  const { rise, z, wide } = STAIR;
  for (const { x, y, deep } of TREADS) {
    kit.box('floor', [0.03, rise, wide], [x, y - rise / 2, z], { layer });
    kit.box('seat', [deep + 0.01, 0.03, wide], [x - deep / 2, y - 0.015, z], { layer });
    kit.box(bright, [0.03, 0.032, wide], [x + 0.008, y - 0.014, z], { layer });
  }
  // The plain interior of the wooden bus draws its own: `shaft` in room-library-decks.ts.
  if (!wooden) stairwell(kit, shell, design);
  for (const [x, along] of POLES)
    kit.rod(bright, new THREE.Vector3(x, step, along), new THREE.Vector3(x, head + 0.1, along), 0.02, layer);
}

function canopy(kit: CoachKit, shell: Shell, above: Swatch) {
  const { front, inner, head } = DOORWAY;
  const roof = head + 0.08;
  const corner = kit.fine ? 3 : 2;
  const steps = every(0, corner, 1).map((i) => (0.34 * i) / corner);
  const edge: [ShellFace, number][] = [
    ['left', front],
    ...steps.map((by): [ShellFace, number] => ['left', REAR + 0.34 - by]),
    ...steps.map((by): [ShellFace, number] => ['rear', 1.22 - by]),
    ['rear', inner],
    ['rear', STAIR.well],
  ];
  const rim = edge.reverse().map(([face, a]) => {
    const { x, z } = shell.at(face, a, roof, -0.03);
    return { cut: shell.at(face, a, head, -0.004).toArray(), top: [x, roof, z] as const };
  });
  const middle = [STAIR.well, roof, front] as const;
  const down = rim.map(({ cut, top }) => [cut, top]);
  const flat = rim.map(({ top }) => [top, middle] as const);
  for (const sheet of [down, flat]) kit.add('saloon', swatch(sheetOver(sheet)(), above));
}

function stairwell(kit: CoachKit, shell: Shell, design: BusDesign) {
  const { sides, above } = liningOf(design);
  const layer = 'saloon' as const;
  const { well, top } = STAIR;
  const { front } = DOORWAY;
  const back = backOf(shell);
  const heights = kit.fine ? [STAIR_FOOT, 2.7, 3.2, 3.55, top] : [STAIR_FOOT, 3.2, top];
  kit.add(
    layer,
    swatch(sheetOver([...BACK_TURN, -0.5, well].map((column) => heights.map((y) => back(column, y))))(), sides)
  );
  const flank = front - BACK.until;
  kit.box(
    sides,
    [0.04, top + 0.02 - STAIR_FOOT, flank],
    [-BACK.side - 0.02, (top + 0.02 + STAIR_FOOT) / 2, front - flank / 2],
    { layer }
  );
  const wall = [back(well, top)[2], BACK.until, front].map((z, column) =>
    [DOORWAY.head + 0.06, 3.2, top].map((y) => [well - 0.006, y, column === 0 ? back(well, y)[2] : z] as const)
  );
  kit.add(layer, swatch(sheetOver(wall)(), sides));
  const roof = [...BACK_TURN, -0.5, well].map((column) => {
    const [x, , z] = back(column, top);
    return [
      [x, top, z],
      [x, top, front],
    ] as const;
  });
  kit.add(layer, swatch(sheetOver(roof)(), above));
}

const handrail = () =>
  [
    new THREE.Vector3(DOORWAY.inner + 0.06, DOORWAY.step + 1.08, -3.76),
    new THREE.Vector3(-0.64, DOORWAY.step + 2.48, -3.74),
  ] as const;

function platformTrim(kit: CoachKit, shell: Shell, design: BusDesign) {
  const { bright, wooden } = design;
  const { front, step, head } = DOORWAY;
  const layer = 'saloon' as const;
  const [toRear, toSide] = [Math.PI, Math.PI / 2];
  const [roof, wall, tail] = [head + 0.08, front - 0.044, REAR + 0.149];
  const at = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const flat = (name: Print, w: number, d: number) =>
    printed(new THREE.PlaneGeometry(w, d), name).rotateX(-Math.PI / 2);
  const upright = (name: Print, w: number, h: number, [x, y, z]: readonly [number, number, number], turn: number) =>
    kit.add('prints', printed(new THREE.PlaneGeometry(w, h), name).rotateY(turn).translate(x, y, z));

  kit.add('prints', flat('slats', 1, 0.9).translate(0.66, step + 0.002, -3.44));
  if (!wooden) {
    kit.print('panelling', [-0.5, step + 0.93, wall], toRear);
    upright('panelling', 1.02, 1.9, [-0.38, step + 0.93, tail], 0);
  }

  const { rise, run, z, wide, well, top } = STAIR;
  for (const { x, y, deep } of TREADS) {
    if (wooden) kit.box('wood', [0.012, rise, wide], [x - 0.006, y - rise / 2, z], { layer });
    else upright('riser', wide, rise, [x, y - rise / 2, z], toSide);
    const parts = Math.round(deep / run);
    for (let i = 0; i < parts; i++) {
      const tread = printed(new THREE.PlaneGeometry(wide, deep / parts + 0.02), 'tread')
        .rotateX(-Math.PI / 2)
        .rotateY(toSide);
      kit.add('prints', tread.translate(x - (deep * (i + 0.5)) / parts + 0.01, y, z));
    }
    kit.box(bright, [0.022, 0.026, wide], [x + 0.012, y - 0.012, z], { layer });
  }

  const [shaft, centre] = [front - REAR - 0.18, (front + REAR) / 2 + 0.05];
  stairwell(kit, shell, design);
  upright('umbrella', 0.46, 0.34, [-1.078, 2.78, -3.35], toSide);

  kit.print('holdTight', [0.65, roof - 0.05, front - 0.047], toRear);
  kit.box('wood', [0.04, 0.1, shaft], [well + 0.02, roof - 0.05, centre], { round: 0.01, layer });
  kit.print('upstairs', [well + 0.042, roof - 0.05, z], toSide);
  kit.print('busNotice', [-0.085, 1.74, wall - 0.004], toRear);
  kit.print('fares', [-0.47, 1.94, wall - 0.004], toRear);
  kit.print('jam', [-0.12, 1.78, tail + 0.004]);
  upright('route', 0.82, 0.123, [-0.4, 2.07, tail + 0.004], 0);

  for (const [x, along] of POLES) kit.rod(bright, at(x, step, along), at(x, roof, along), 0.018, layer);
  kit.rod(bright, ...handrail(), 0.018, layer);

  const down = new THREE.Matrix4().makeRotationX(Math.PI / 2);
  kit.lamp(
    { layer: 'lamps', lens: 'headlamp', bezel: bright, radius: 0.085 },
    down.clone().setPosition(0.62, roof - 0.004, -3.45)
  );
  kit.lamp(
    { layer: 'lamps', lens: 'headlamp', bezel: bright, radius: 0.075 },
    down.clone().setPosition(-0.62, top - 0.024, -3.4)
  );
}

function platformBits(kit: CoachKit, { bright, wooden }: BusDesign) {
  const { front, step, head } = DOORWAY;
  const layer = 'saloon' as const;
  const [toRear, roof, tail] = [Math.PI, head + 0.08, REAR + 0.149];
  const at = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const { well } = STAIR;

  const dressed = (x: number, along: number, from: number, to: number) => {
    for (const y of every(from + 0.12, to - 0.08, 0.085)) {
      const band = new THREE.CylinderGeometry(0.0202, 0.0202, 0.07, 12, 1, true);
      kit.add(layer, swatch(band.translate(x, y, along), 'white'));
    }
    for (const y of [from + 0.008, to - 0.008]) {
      const foot = new THREE.CylinderGeometry(0.036, 0.046, 0.016, 12);
      kit.add(
        layer,
        swatch(y > 1 ? foot.rotateX(Math.PI).translate(x, y, along) : foot.translate(x, y, along), bright)
      );
    }
  };
  if (!wooden) for (const [x, along] of POLES) dressed(x, along, step, roof);

  const rail = handrail();
  for (const share of [0.02, 0.36, 0.7]) {
    const held = rail[0].clone().lerp(rail[1], share);
    kit.rod(bright, held, at(held.x, held.y - 0.03, tail), 0.009, layer);
    kit.add(
      layer,
      swatch(new THREE.CylinderGeometry(0.026, 0.026, 0.01, 10).rotateX(Math.PI / 2), bright),
      new THREE.Matrix4().setPosition(held.x, held.y - 0.03, tail + 0.005)
    );
  }
  for (const end of rail)
    kit.add(layer, swatch(new THREE.SphereGeometry(0.026, 10, 7), bright), new THREE.Matrix4().setPosition(end));

  kit.rod('rubber', at(0.9, roof - 0.035, -3.82), at(0.9, roof - 0.035, front - 0.05), 0.006, layer);
  for (const along of [-3.76, -3.42, -3.1])
    kit.box(bright, [0.012, 0.045, 0.012], [0.9, roof - 0.02, along], { layer });
  for (const along of [-3.72, -3.18])
    kit.box(wooden ? 'leather' : 'cream', [1.16 - well, 0.02, 0.035], [(1.16 + well) / 2, roof - 0.006, along], {
      layer,
    });
  kit.box('brass', [0.055, 0.09, 0.012], [1.14, 1.62, front - 0.06], { round: 0.005, layer });
  kit.add(
    layer,
    swatch(new THREE.SphereGeometry(0.018, 10, 6), 'red'),
    new THREE.Matrix4().setPosition(1.14, 1.63, front - 0.068)
  );

  kit.box(bright, [0.15, 0.17, 0.09], [0.25, 1.36, front - 0.145], { round: 0.012, layer });
  kit.box('gloss', [0.1, 0.012, 0.03], [0.25, 1.444, front - 0.145], { layer });
  kit.print('ticketBox', [0.25, 1.365, front - 0.1915], toRear);

  const bottle = turnedPart([
    [0.052, 0],
    [0.056, 0.02],
    [0.056, 0.27],
    [0.04, 0.31],
    [0.016, 0.33],
    [0.016, 0.37],
    [0, 0.37],
  ]);
  kit.add(layer, swatch(bottle, 'red'), new THREE.Matrix4().setPosition(0.04, 1.02, tail + 0.07));
  kit.box('gloss', [0.02, 0.03, 0.09], [0.04, 1.39, tail + 0.08], { round: 0.006, layer });
  kit.rod('rubber', at(0.04, 1.38, tail + 0.11), at(-0.035, 1.16, tail + 0.12), 0.008, layer);
  for (const y of [1.08, 1.25]) kit.box(bright, [0.122, 0.018, 0.12], [0.04, y, tail + 0.062], { layer });
}

const turnedPart = (profile: readonly (readonly [number, number])[]) =>
  new THREE.LatheGeometry(
    profile.map(([radius, y]) => new THREE.Vector2(radius, y)),
    14
  );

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
  const bumper = fine ? [-1.08, -0.8, 0, 0.8, 1.08] : [-1.02, 0, 1.02];
  const line = bumper.map((x): [number, number] => [x, 0.46]);
  kit.trim(trim, shell.bead('front', line, 0.05, { sides: 6, lift: 0.03 }));
  for (const [x, y] of [line[0], line[line.length - 1]])
    kit.trim(trim, new THREE.SphereGeometry(0.05, 6, 3), shell.seat('front', x, y, 0.03));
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
  const materials = {
    paint,
    parts: partsMat(fine),
    lamps,
    saloon: saloonMat(fine),
    glass,
    prints: printsMat({ night: 0.55, day: 0.14 }),
  };
  dress(
    group,
    coachwork(`${design.key}${steer}`, fine, (kit) => {
      bodywork(kit, shell, design);
      runningGear(kit, shell, design, steer);
      mouldings(kit, shell, design);
      glazing(kit, shell, design);
      platform(kit, shell, design);
      tail(kit, shell, design);
      nose(kit, shell, design);
    }),
    materials
  );
  if (fine) group.add(nearby(NOTICED, `${design.key}-platform`, (kit) => platformBits(kit, design), materials));
  const closed = new THREE.Group();
  dress(
    closed,
    coachwork(`${design.key}-closed`, fine, (kit) => painted(kit, design)),
    materials
  );
  const { saloon } = design;
  const furniture = saloon && furnished(saloon.interior, fine, closed);
  group.add(furniture?.inside ?? closed);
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
      const stop = nodeDisplayName(targetNodeId, 'classic').toUpperCase().replaceAll("'", '’');
      addLettering(group, board, letters(stop, STOP.height, 'stop', STOP.room), seat(STOP.x));
    }
  }
  eveningLamp(group, { colour: 0xffc27a, intensity: 0.05, reach: 3.4, size: 0.5 }, { x: 0.8, y: 1.9, z: REAR - 0.1 });
  return { group, paint, lamps, room: furniture && { ...saloon.room, roll: furniture.roll } };
}

const NOTICED = 16;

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
  saloon: { interior: busInterior, room: BUS_ROOM },
};

/** An unseen step halfway up: the platform is too high to walk onto in one. */
const STOOP = { height: 0.22, reach: 0.6 };
const HALF_WIDTH = 1.25;

export const BUS_ENTRANCE: Entrance = {
  way: ({ x, z }) => {
    if (z < REAR - 0.5) return [new THREE.Vector3(0.66, 1.7, REAR - 0.9)];
    if (x > 0) return [new THREE.Vector3(2.1, 1.7, -3.45)];
    return [new THREE.Vector3(-1.8, 1.7, REAR - 0.8), new THREE.Vector3(0.66, 1.7, REAR - 0.9)];
  },
  inside: () => [new THREE.Vector3(0.66, DOORWAY.step + 1.6, -3.5)],
  solids: [
    block(-HALF_WIDTH, 0, DOORWAY.front, HALF_WIDTH, 3, FRONT),
    block(-HALF_WIDTH, 0, REAR, DOORWAY.inner, 3, DOORWAY.front),
    block(DOORWAY.inner, 0, REAR, HALF_WIDTH, DOORWAY.step, DOORWAY.front),
    block(DOORWAY.inner, 0, REAR - STOOP.reach, HALF_WIDTH + STOOP.reach, STOOP.height, DOORWAY.front),
  ],
  roof: block(-HALF_WIDTH, 0, REAR, HALF_WIDTH, 4.2, FRONT),
};

export function createBus(
  targetNodeId: number,
  { body = LONDON.colour, hover = LONDON.tint }: BusPaint = {},
  fine = true
): VehicleHandle {
  const { group, paint, lamps, room } = buildBus(targetNodeId, { ...LONDON, colour: body }, fine);
  const handle = makeHandle(
    group,
    hitBox(group, [2.8, 4.5, 8.3], 2.25),
    'bus',
    targetNodeId,
    { tint: [paint], tintColor: hover, glow: [lamps] },
    { rideOffsetY: 1.7, rideForwardLocal: new THREE.Vector3(0, 0, 1) }
  );
  handle.chassis = BUS_CHASSIS;
  handle.entrance = BUS_ENTRANCE;
  handle.room = room;
  return handle;
}
