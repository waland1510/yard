import * as THREE from 'three';
import { clearPanes, dissolving, sampleOfGlass } from './clear-glass';
import { CloseUp } from './close-up';
import { holeIn, withHoles } from './cut-out';
import { BUOY, deckGear, deckPrints, endRails, hangGate } from './ferry-gear';
import {
  AFT_DOOR,
  DECK,
  FERRY_HULL,
  type FerryPane,
  FLOOR,
  ferryDoors,
  flank,
  SALOON,
  SIDES,
  saloonPanes,
  WELL,
  WHEELHOUSE,
  wheelhousePanes,
} from './ferry-plan';
import { furnished } from './interior';
import { BERTH } from './river-pier';
import { FERRY_ROOM, FERRY_VIEW, ferryInterior, GANGWAY } from './room-ferry';
import { dress, hitBox, nearby } from './vehicle-assembly';
import { cell, lampsMat, partsMat, type Swatch } from './vehicle-atlas';
import { type CoachKit, chamfered, coachwork } from './vehicle-coach';
import { block, type Entrance, eveningLamp, makeHandle, mat, paintMat, type VehicleHandle } from './vehicle-kit';
import { printed, printsMat } from './vehicle-prints';
import { every, type Outline, rectangle, type Shell, surface } from './vehicle-shell';
import { type CabinPlan, cabinGlass, Glazier } from './vehicle-windows';

export { FERRY_HULL, hullShell } from './ferry-plan';

interface FerryPaint {
  hull?: number;
  keel?: Swatch;
  roof?: number;
  hover?: number;
}

export function layHull(kit: CoachKit, shell: Shell, strake: Swatch, wells: readonly Outline[] = []) {
  const { fine } = kit;
  const { width, top, rear, front } = shell.spec;
  const cuts = {
    x: fine ? [-0.8, -0.4, 0, 0.4, 0.8] : [0],
    z: every(rear + 0.6, front - 0.5, fine ? 0.35 : 1.1),
  };
  kit.add(
    'paint',
    shell.skin({
      ...cuts,
      y: fine ? [-0.1, 0.15, 0.4, 0.65] : [0.3],
      curve: fine ? 3 : 1,
      hole: (face) => face === 'top',
    })
  );
  const planks = shell.skin({
    ...cuts,
    y: [],
    curve: 1,
    hole: (face) => face !== 'top',
    sheet: (_, x, z) => [(x + width / 2) / width, (z - rear) / (front - rear)],
  });
  const deck = withHoles(
    planks,
    wells.map((well) => [well, { axis: 'y', side: 1, beyond: 0.5 }] as const)
  );
  kit.add('parts', cell(deck, 'planks'), new THREE.Matrix4().makeTranslation(0, -0.05, 0));
  const belt = { sides: fine ? 6 : 4, curve: fine ? 4 : 1 };
  kit.trim(strake, shell.belt(top - 0.06, 0.055, belt));
  kit.trim('white', shell.belt(0.12, 0.03, { ...belt, sides: 4 }));
}

export function deckRail(kit: CoachKit, shell: Shell, name: Swatch, from: number, height: number, ashore = from) {
  const { top } = shell.spec;
  for (const side of SIDES) {
    const posts = every(side > 0 ? ashore : from, 3, kit.fine ? 0.62 : 1.5);
    const spots = posts.map((z) => shell.at(flank(side), z, top - 0.08).add(new THREE.Vector3(-side * 0.1, 0.05, 0)));
    spots.forEach((foot, i) => {
      const head = foot.clone().add(new THREE.Vector3(0, height, 0));
      kit.rod(name, foot, head, 0.018);
      if (i === 0) return;
      const last = spots[i - 1];
      for (const share of kit.fine ? [1, 0.5] : [1]) {
        const lift = new THREE.Vector3(0, height * share, 0);
        kit.rod(name, last.clone().add(lift), foot.clone().add(lift), share === 1 ? 0.024 : 0.012);
      }
    });
  }
}

function ring(kit: CoachKit, name: Swatch, radius: number, tube: number, at: THREE.Vector3) {
  const torus = new THREE.TorusGeometry(radius, tube, kit.fine ? 8 : 5, kit.fine ? 18 : 10).rotateY(Math.PI / 2);
  kit.trim(name, torus.translate(at.x, at.y, at.z));
}

function pennant(kit: CoachKit, name: Swatch, at: THREE.Vector3, w: number, h: number) {
  const steps = kit.fine ? 8 : 2;
  const position: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const sway = Math.sin(t * 5) * 0.07 * t;
    position.push(at.x + sway, at.y - t * 0.05, at.z - t * w, at.x + sway, at.y + h - t * 0.05, at.z - t * w);
    if (i === steps) break;
    const k = i * 2;
    index.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
  }
  const flat = new Array((position.length / 3) * 2).fill(0);
  for (const turned of [index, [...index].reverse()]) {
    const cloth = surface(position, flat, [...turned]);
    cloth.computeVertexNormals();
    kit.trim(name, cloth);
  }
}

function ensign(kit: CoachKit, at: THREE.Vector3) {
  pennant(kit, 'red', at, 0.62, 0.38);
  for (const side of SIDES) {
    const [corner, over] = [at.clone().setX(side * 0.004), at.clone().setX(side * 0.008)];
    pennant(kit, 'navy', corner.add(new THREE.Vector3(0, 0.19, 0)), 0.28, 0.19);
    pennant(kit, 'white', over.add(new THREE.Vector3(0, 0.27, 0)), 0.28, 0.03);
  }
}

const CABIN: CabinPlan = {
  key: 'ferry',
  halfWidth: 1.05,
  rear: -2.5,
  front: 2.1,
  decks: [[0.92, 3.4]],
  aisle: 0.6,
  rows: [1.7, 0.85],
  lining: 0xc9a06a,
  ceiling: 0xefe0bf,
  upholstery: '#2c4a5e',
  lit: true,
  riders: 0.4,
};

const HATCH = { over: rectangle(-0.83, 0.72, 0.83, 1.2), ahead: rectangle(-0.83, 2.6, 0.83, 2.9) };

function superstructure(kit: CoachKit) {
  const { fine } = kit;
  const cuts = { x: fine ? [-0.4, 0, 0.4] : [], y: fine ? [1.5, 2.1] : [], z: [], curve: fine ? 3 : 1 };
  const panes = [...saloonPanes(fine), ...wheelhousePanes(fine)];
  const doors = ferryDoors(fine);
  const open = [...panes, ...doors];
  const holes = (body: Shell, beyond: (pane: FerryPane) => number) =>
    open.filter(({ shell }) => shell === body).map((pane) => holeIn(body, pane.face, pane.outline, beyond(pane)));
  const saloon = SALOON.skin({
    ...cuts,
    x: [...cuts.x, -0.83, 0.83],
    hole: (face, x) => face === 'front' && Math.abs(x) < 0.83,
  });
  const wheelhouse = WHEELHOUSE.skin({
    ...cuts,
    y: [...cuts.y, 2.72],
    hole: (face, _, y) => face === 'rear' && y < 2.72,
  });
  kit.trim(
    'cream',
    withHoles(saloon, [
      ...holes(SALOON, ({ face }) => (face === 'rear' ? 2.3 : 0.9)),
      [HATCH.over, { axis: 'y', side: 1, beyond: 2.5 }],
    ])
  );
  kit.trim(
    'cream',
    withHoles(
      wheelhouse,
      holes(WHEELHOUSE, ({ face }) => (face === 'front' ? 1.7 : 0.6))
    )
  );
  const roof = (w: number, d: number, y: number, z: number) =>
    (fine ? chamfered(w, 0.09, d, 0.035) : new THREE.BoxGeometry(w, 0.09, d)).translate(0, y, z);
  const low = withHoles(roof(2.55, 3.75, 2.74, -0.85), [
    [HATCH.over, { axis: 'y', side: 1, beyond: 2.7 }],
    [HATCH.over, { axis: 'y', side: -1, beyond: -2.78 }],
    [HATCH.ahead, { axis: 'z', side: 1, beyond: 0.95 }],
  ]);
  kit.add('accent', low).add('accent', roof(1.9, 1.75, 3.54, 1.35));

  const glazier = new Glazier(kit, CABIN);
  for (const { shell, face, outline } of panes) glazier.pane(shell, face, outline, 0.018, 1);
  for (const { shell, face, outline } of doors) {
    glazier.sheet(shell.patch(face, outline, 0.002, 1), face === 'right');
    kit.trim('wood', shell.bead(face, outline, 0.026, { sides: fine ? 5 : 3, closed: true }));
  }
  if (!fine) return;
  aftWall(kit);
  foreWall(kit);
}

const AFT = SALOON.spec.rear;
const BOARDS = { wide: 2.4, tall: 1.8, foot: 0.92 };

function foreWall(kit: CoachKit) {
  const { wide, tall, foot } = BOARDS;
  const [half, low, high] = [0.72, 0.98, 1.97];
  const part = [0.5 - half / wide, (low - foot) / tall, 0.5 + half / wide, (high - foot) / tall] as const;
  const wall = WHEELHOUSE.patch('front', rectangle(-half, low, half, high), 0.006, 1);
  kit.add('prints', printed(wall, 'boards', part));
  kit.add('prints', printed(WHEELHOUSE.patch('front', rectangle(-0.5, 2.04, 0.5, 2.195), 0.014, 1), 'nameBoard'));
  const rail = every(-half, half, 0.24).map((x): [number, number] => [x, 1.985]);
  kit.trim('wood', WHEELHOUSE.bead('front', rail, 0.018, { sides: 5 }));
}

function aftWall(kit: CoachKit) {
  const place = (x: number, y: number, lift: number) =>
    new THREE.Matrix4().makeRotationY(Math.PI).setPosition(x, y, AFT - lift);
  const boarded = (x0: number, y0: number, x1: number, y1: number) => {
    const { wide, tall, foot } = BOARDS;
    const part = [0.5 - x1 / wide, (y0 - foot) / tall, 0.5 - x0 / wide, (y1 - foot) / tall] as const;
    kit.add('prints', printed(SALOON.patch('rear', rectangle(x0, y0, x1, y1), 0.006, 1), 'boards', part));
  };
  const [low, high] = [0.96, 2.595];
  boarded(-1.0, low, -0.975, high);
  boarded(-0.975, low, -0.365, 1.565);
  boarded(-0.975, 2.435, -0.365, high);
  boarded(-0.365, low, -0.28, high);
  boarded(0.42, low, 1.0, high);
  for (const [x, w] of [
    [-0.66, 0.7],
    [0.74, 0.6],
  ])
    kit.box('wood', [w, 0.075, 0.03], [x, 0.965, AFT - 0.012], { round: 0.01 });
  for (const x of [-1.03, 1.03]) {
    const corner = every(0.92, 2.68, 0.35).map((y): [number, number] => [x, y]);
    kit.trim('cream', SALOON.bead('rear', corner, 0.034, { sides: 6 }));
  }
  for (const side of SIDES) {
    const face = flank(side);
    for (const [y0, y1] of [
      [0.92, 1.565],
      [2.435, 2.62],
    ]) {
      const { tall, foot } = BOARDS;
      const wall = SALOON.patch(face, rectangle(-2.4, y0, 0.55, y1), 0.006, 1);
      kit.add('prints', printed(wall, 'boards', [0, (y0 - foot) / tall, 1, (y1 - foot) / tall]));
    }
    kit.add('prints', printed(SALOON.patch(face, rectangle(-1.75, 2.44, -0.65, 2.61), 0.02, 1), 'nameBoard'));
    const sill = every(-2.42, 0.6, 0.5).map((z): [number, number] => [z, 1.55]);
    kit.trim('wood', SALOON.bead(face, sill, 0.022, { sides: 5 }));
  }

  const [middle, foot] = [(AFT_DOOR.from + AFT_DOOR.to) / 2, 0.96];
  for (const x of [middle - 0.36, middle + 0.36])
    kit.box('wood', [0.09, 1.72, 0.07], [x, foot + 0.84, AFT - 0.02], { round: 0.014 });
  kit.box('wood', [0.86, 0.1, 0.085], [middle, foot + 1.67, AFT - 0.025], { round: 0.014 });
  kit.box('steel', [0.8, 0.05, 0.14], [middle, 0.955, AFT - 0.05], { round: 0.015 });
  kit.print('mindHead', [middle, foot + 1.67, AFT - 0.07], Math.PI);

  kit.print('sailings', [0.77, 1.99, AFT - 0.012], Math.PI);
  kit.print('ferryNotice', [-0.67, 1.27, AFT - 0.012], Math.PI);
  const buoy = new THREE.Vector3(...BUOY);
  kit.trim('orange', new THREE.TorusGeometry(0.2, 0.05, 10, 26), place(buoy.x, buoy.y, 0.05));
}

function aftDeck(kit: CoachKit) {
  const deck = FERRY_HULL.skin({
    x: [-0.8, -0.4, 0, 0.4, 0.8],
    y: [],
    z: [-3.4, -3.1, -2.8, AFT],
    curve: 2,
    hole: (face, _, z) => face !== 'top' || z > AFT,
    sheet: (_, x, z) => [(x + 1.4) / 2.8, (z + 3.9) / 1.36],
  });
  kit.add('prints', printed(deck, 'deck'), new THREE.Matrix4().makeTranslation(0, -0.045, 0));

  const [x, z, seat] = [-0.87, -3.05, 1.33];
  for (let i = 0; i < 5; i++) kit.box('wood', [0.058, 0.026, 0.94], [x - 0.15 + i * 0.075, seat, z], { round: 0.008 });
  for (const [lift, back] of [
    [0.17, -0.225],
    [0.28, -0.245],
    [0.39, -0.265],
  ])
    kit.box('wood', [0.024, 0.075, 0.94], [x + back, seat + lift, z], { round: 0.008, turn: [0, 0, 0.18] });
  for (const end of [-0.36, 0.36]) {
    const foot = (dx: number, dy: number) => new THREE.Vector3(x + dx, seat + dy, z + end);
    kit.rod('gunmetal', foot(-0.18, -0.02), foot(0.18, -0.02), 0.014);
    kit.rod('gunmetal', foot(0.13, -0.02), foot(0.16, -0.38), 0.014);
    kit.rod('gunmetal', foot(-0.14, -0.38), foot(-0.27, 0.43), 0.014);
  }
  kit.box('red', [0.26, 0.27, 0.62], [x + 0.02, seat - 0.2, z], { round: 0.012 });
  kit.box('white', [0.275, 0.02, 0.635], [x + 0.02, seat - 0.075, z], { round: 0.006 });
  kit.print('lifeJackets', [x + 0.1515, seat - 0.19, z], Math.PI / 2);

  const [heel, truck] = [new THREE.Vector3(0, 1.0, -3.84), new THREE.Vector3(0, 2.75, -4.12)];
  kit.rod('white', heel, truck, 0.017);
  kit.trim('brass', new THREE.SphereGeometry(0.032, 10, 7).translate(truck.x, truck.y, truck.z));
  ensign(kit, new THREE.Vector3(0, 2.3, -4.08));
}

function fittings(kit: CoachKit) {
  const { fine } = kit;
  deckRail(kit, FERRY_HULL, 'steel', GANGWAY.from, 0.62, GANGWAY.to + 0.06);
  endRails(kit);
  if (fine) aftDeck(kit);
  else {
    kit.box('wood', [0.34, 0.05, 0.9], [-0.85, 1.3, -3.05]);
    kit.box('gunmetal', [0.05, 0.36, 0.7], [-0.85, 1.1, -3.05]);
  }
  for (const side of SIDES) {
    const hook = SALOON.at(flank(side), 0.86, 1.8, 0.05);
    ring(kit, 'orange', 0.21, 0.05, hook);
    if (!fine) continue;
    for (const z of every(-2.8, 1.6, 1.1)) ring(kit, 'rubber', 0.2, 0.075, FERRY_HULL.at(flank(side), z, 0.42, 0.06));
  }
  kit.trim('gloss', new THREE.CylinderGeometry(0.17, 0.2, 0.85, fine ? 14 : 7).translate(0, 3.2, -1.7));
  kit.trim('red', new THREE.CylinderGeometry(0.182, 0.186, 0.2, fine ? 14 : 7).translate(0, 3.32, -1.7));
  kit.rod('white', new THREE.Vector3(0, 3.55, 1.0), new THREE.Vector3(0, 4.7, 0.9), 0.03);
  kit.rod('white', new THREE.Vector3(-0.4, 4.2, 0.94), new THREE.Vector3(0.4, 4.2, 0.94), 0.018);
  pennant(kit, 'red', new THREE.Vector3(0, 4.25, 0.9), 0.75, 0.34);
  const lamp = (x: number, y: number, z: number, radius: number) =>
    kit.lamp(
      { layer: 'lamps', lens: 'headlamp', bezel: 'chrome', radius },
      new THREE.Matrix4().makeTranslation(x, y, z)
    );
  lamp(0, 3.73, 2.0, 0.12);
  kit.lamp({ layer: 'lamps', lens: 'headlamp', bezel: 'brass', radius: 0.055 }, SALOON.seat('rear', 0.76, 2.4, 0.03));
  kit.lamp(
    { layer: 'lamps', lens: 'tail', bezel: 'gloss', radius: 0.06 },
    new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(0.93, 3.35, 1.6)
  );
}

const ENTRANCE: Entrance = {
  way: ({ x, z }) => {
    const gate = new THREE.Vector3(3.2, 1.96, -3.2);
    const onPier = Math.abs(x + BERTH.x) < 1.3 && z > -BERTH.z;
    return onPier ? [gate] : [new THREE.Vector3(-BERTH.x, 1.8, -BERTH.z), new THREE.Vector3(3.3, 1.96, -4.2), gate];
  },
  inside: () => [
    new THREE.Vector3(1.4, DECK + 1.7, -3.2),
    new THREE.Vector3(0.1, DECK + 1.66, -3.1),
    new THREE.Vector3(0.07, FLOOR + 1.78, -2.62),
    new THREE.Vector3(0.05, FLOOR + 1.7, -2.05),
  ],
  solids: [
    block(-1.46, -0.3, -3.85, 1.46, DECK + 0.02, -2.55),
    block(-1.6, -0.3, -2.55, 1.6, 2.75, 4.4),
    block(-1.02, DECK, -3.5, -0.68, 1.32, -2.6),
    block(-1.46, DECK, -3.65, -1.36, 1.6, -2.55),
  ],
  roof: block(-1.22, 0.5, -2.7, 1.22, 3.5, 2.15),
};

const panesAround = () =>
  [...saloonPanes(), ...wheelhousePanes()].map(({ shell, face, outline }) => shell.patch(face, outline, 0.004, 1));

const NOTICED = 18;

export function createFerry(
  targetNodeId: number,
  { hull = 0x1f3550, keel = 'red', roof = 0xb02a2a, hover = 0x7fd0ff }: FerryPaint = {},
  fine = true
): VehicleHandle {
  const group = new THREE.Group();
  group.name = `ferry-${targetNodeId}`;
  const paint = paintMat(hull, 0.05);
  const lamps = lampsMat(fine, 1.7, 0.4);
  const glass = dissolving(cabinGlass(CABIN, fine), FERRY_VIEW);
  const materials = {
    paint,
    accent: mat(roof, 0.55),
    parts: partsMat(fine),
    lamps,
    glass,
    prints: printsMat({ night: 0.16, day: 0.04 }),
  };
  dress(
    group,
    coachwork(`ferry-${keel}`, fine, (kit) => {
      layHull(kit, FERRY_HULL, keel, WELL);
      superstructure(kit);
      fittings(kit);
    }),
    materials
  );
  const gear = { ...materials, prints: deckPrints() };
  if (fine) group.add(nearby(NOTICED, 'ferry-gear', deckGear, gear));
  const gate = hangGate(NOTICED, fine, gear);
  const { inside } = furnished(ferryInterior, fine);
  const panes = new CloseUp(ferryInterior.reach, () => [clearPanes(panesAround())]);
  group.add(gate.leaf, inside, panes, sampleOfGlass());
  eveningLamp(group, { colour: 0xffc27a, intensity: 0.08, reach: 5, size: 0.6 }, { x: 0, y: 2.4, z: -2.9 });
  const handle = makeHandle(
    group,
    hitBox(group, [3.6, 4.4, 8.4], 1.8),
    'river',
    targetNodeId,
    { tint: [paint], tintColor: hover, glow: [lamps, glass] },
    { rideOffsetY: 1.8, rideForwardLocal: new THREE.Vector3(0, 0, 1) }
  );
  handle.entrance = ENTRANCE;
  handle.room = { ...FERRY_ROOM, doors: gate.swing };
  return handle;
}
