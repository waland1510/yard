import * as THREE from 'three';
import type { Swatch } from '../vehicle-atlas';
import { deckRail } from '../vehicle-boats';
import type { CoachKit } from '../vehicle-coach';
import { every, rectangle, rounded, surface } from '../vehicle-shell';
import { type CabinPlan, Glazier } from '../vehicle-windows';
import { cornersOf, flank, heartPart, inOpening, outlineOf, SIDES } from './room-bodywork';
import { dreamPrints } from './room-prints';
import { stepsBetween, YACHT, YACHT_CABIN, YACHT_HULL, YACHT_PANES } from './room-yacht-plan';

const { deck: DECK, sundeck: SUN, aft: AFT, floor: FLOOR, stairs: STAIRS, hatch: HATCH, gate: GATE } = YACHT;
type Point = readonly [number, number, number];
const spot = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const isOpen = (x: number, z: number) =>
  z > AFT ? z < YACHT.fore && Math.abs(x) < 1.08 : z > HATCH.from && x > HATCH.x[0] && x < HATCH.x[1];

function hull(kit: CoachKit) {
  const { fine } = kit;
  const { top, rear, front } = YACHT_HULL.spec;
  const lengths = every(rear + 0.6, front - 0.5, fine ? 0.35 : 1.1);
  kit.add(
    'paint',
    YACHT_HULL.skin({
      x: fine ? [-0.8, -0.4, 0, 0.4, 0.8] : [0],
      y: fine ? [-0.1, 0.15, 0.4, 0.65] : [0.3],
      z: lengths,
      curve: fine ? 3 : 1,
      hole: (face) => face === 'top',
    })
  );
  const planks = YACHT_HULL.skin({
    x: [-1.08, ...HATCH.x, 1.08],
    y: [],
    z: [...lengths, HATCH.from, AFT, YACHT.fore].sort((a, b) => a - b),
    curve: 1,
    hole: (face, x, z) => face !== 'top' || isOpen(x, z),
  });
  kit.trim('white', planks, new THREE.Matrix4().makeTranslation(0, -0.05, 0));
  const belt = { sides: fine ? 6 : 4, curve: fine ? 4 : 1 };
  kit.trim('pink', YACHT_HULL.belt(top - 0.06, 0.055, belt));
  if (fine) kit.trim('blush', YACHT_HULL.belt(0.12, 0.03, { ...belt, sides: 4 }));
}

function cabin(kit: CoachKit) {
  const { fine } = kit;
  const [left, right] = HATCH.x;
  kit.add(
    'accent',
    YACHT_CABIN.skin({
      x: [-0.82, left, right, 0.82, ...(fine ? [0] : [])],
      y: [1.24, 1.84, ...(fine ? [1.54] : [])],
      z: [-1.4, -0.3, -0.12, 1.05, ...(fine ? [0.46] : [])],
      curve: fine ? 4 : 1,
      hole: (face, a, b) =>
        face === 'top' ||
        (face === 'rear' && a > left && a < right) ||
        YACHT_PANES.some((pane) => pane.face === face && inOpening(pane, a, b)),
    })
  );
  for (const pane of YACHT_PANES) {
    kit.add('accent', cornersOf(YACHT_CABIN, pane, fine));
    const rim = YACHT_CABIN.bead(pane.face, outlineOf(pane, fine), 0.024, { sides: fine ? 5 : 3, closed: true });
    kit.trim('pearl', rim);
  }
  kit.box('pearl', [2.38, 0.1, 3.36], [0, SUN - 0.05, 0.02], { round: 0.04 });
  if (fine)
    for (const [i, x] of every(-1, 1, 0.2).entries())
      kit.box(i % 2 ? 'white' : 'blush', [0.19, 0.012, 3.2], [x, SUN + 0.002, 0.02]);
  for (const x of HATCH.x) kit.rod('pearl', spot(x, DECK, AFT), spot(x, SUN - 0.08, AFT), 0.035);
}

function decks(kit: CoachKit) {
  const { fine } = kit;
  if (fine)
    for (const [i, x] of every(-1.1, 1.1, 0.2).entries()) {
      const to = x > HATCH.x[0] && x < HATCH.x[1] ? HATCH.from : STAIRS.from;
      kit.box(i % 2 ? 'white' : 'blush', [0.19, 0.014, to + 3.82], [x, DECK + 0.02, (to - 3.82) / 2]);
    }

  const [x0, x1] = STAIRS.x;
  const [middle, wide] = [(x0 + x1) / 2, x1 - x0];
  const tops = [...stepsBetween(DECK, SUN, STAIRS.steps), SUN];
  tops.forEach((top, i) => {
    const z = STAIRS.from + i * STAIRS.tread;
    const rise = (SUN - DECK) / (STAIRS.steps + 1);
    kit.box('pink', [wide, rise, 0.02], [middle, top - rise / 2 - (top === SUN ? 0.1 : 0.012), z]);
    if (top === SUN) return;
    kit.box('white', [wide, 0.03, STAIRS.tread + 0.03], [middle, top - 0.015, z + STAIRS.tread / 2 - 0.015], {
      round: 0.01,
    });
    kit.box('pearl', [0.03, top - DECK, STAIRS.tread], [x0, (top + DECK) / 2, z + STAIRS.tread / 2]);
  });

  const [left, right] = HATCH.x;
  const [centre, across, long] = [(left + right) / 2, right - left, AFT - HATCH.from];
  const along = (HATCH.from + AFT) / 2;
  kit.box('pearl', [0.05, 1.02, long], [left - 0.025, DECK + 0.51, along], { round: 0.02 });
  kit.box('pink', [1.26 - right, 0.56, long - 0.02], [(1.26 + right) / 2, DECK + 0.28, along], { round: 0.04 });
  kit.box('pearl', [1.22 - right, 0.1, long - 0.06], [(1.26 + right) / 2, DECK + 0.6, along], { round: 0.045 });
  for (const x of HATCH.x) kit.box('blush', [0.02, DECK - FLOOR, long], [x, (DECK + FLOOR) / 2, along]);
  const falls = [...stepsBetween(DECK, FLOOR, HATCH.steps), FLOOR];
  falls.forEach((top, i) => {
    const z = HATCH.from + i * HATCH.tread;
    const drop = (DECK - FLOOR) / (HATCH.steps + 1);
    kit.box('pink', [across, drop, 0.02], [centre, top + drop / 2, z + 0.012]);
    const deep = top === FLOOR ? AFT - z : HATCH.tread;
    kit.box('white', [across, 0.03, deep], [centre, top - 0.015, z + deep / 2]);
    if (fine && top !== FLOOR) kit.box('chrome', [across, 0.012, 0.03], [centre, top, z + deep - 0.02]);
  });
}

function railing(kit: CoachKit, feet: readonly THREE.Vector3[], high: number, name: Swatch = 'pink') {
  const up = (foot: THREE.Vector3, share: number) => foot.clone().setY(foot.y + high * share);
  feet.forEach((foot, i) => {
    kit.rod('chrome', foot, up(foot, 1), 0.017);
    const next = feet[i + 1];
    if (!next) return;
    kit.rod(name, up(foot, 1), up(next, 1), 0.03);
    for (const share of kit.fine ? [0.34, 0.67] : []) kit.rod('chrome', up(foot, share), up(next, share), 0.01);
  });
}

function rails(kit: CoachKit) {
  const { fine } = kit;
  const { rail } = YACHT;
  const edge = (side: 1 | -1, z: number) => {
    const { x } = YACHT_HULL.at(flank(side), z, YACHT_HULL.spec.top - 0.08);
    return spot(x - side * 0.1, DECK, z);
  };
  const [from, to] = [-3.8, -1.62];
  const starboard = every(from, to, fine ? 0.545 : 1.09).map((z) => edge(-1, z));
  const stern = (fine ? [0.38, -0.38] : [0]).map((x) => spot(x, DECK, from - 0.02));
  railing(kit, [edge(1, GATE[0] - 0.01), edge(1, from), ...stern, ...starboard], rail);
  railing(
    kit,
    [GATE[1], -2.14, to].map((z) => edge(1, z)),
    rail
  );
  deckRail(kit, YACHT_HULL, 'chrome', -1.55, 0.42, -1.55);

  const above = (x: number, z: number) => spot(x, SUN, z);
  for (const side of SIDES) {
    const run =
      side === 1 ? every(AFT + 0.06, 0.94, fine ? 0.635 : 2.53) : every(AFT + 0.06, 0.94, fine ? 0.635 : 2.53);
    railing(
      kit,
      run.map((z) => above(side * 1.1, z)),
      rail - 0.02
    );
  }
  railing(
    kit,
    (fine ? [1.1, 0.33, HATCH.x[0] - 0.02] : [1.1, HATCH.x[0]]).map((x) => above(x, AFT + 0.06)),
    rail - 0.02
  );
  const [low, high] = [edge(-1, STAIRS.from).setY(DECK + rail), above(-1.1, AFT + 0.06).setY(SUN + rail - 0.02)];
  kit.rod('pink', low, high, 0.03);
}

function windscreen(kit: CoachKit) {
  const path: readonly Point[] = [
    [-1.12, SUN, 0.94],
    [-1.04, SUN, 1.46],
    [1.04, SUN, 1.46],
    [1.12, SUN, 0.94],
  ];
  const lean = ([x, y, z]: Point): Point => [x * 0.96, y + 0.86, z - 0.14];
  const [position, index]: number[][] = [[], []];
  for (let i = 0; i + 1 < path.length; i++) {
    const base = position.length / 3;
    position.push(...path[i], ...path[i + 1], ...lean(path[i + 1]), ...lean(path[i]));
    index.push(base, base + 1, base + 2, base, base + 2, base + 3);
    kit.rod('pink', spot(...path[i]), spot(...path[i + 1]), 0.035);
    kit.rod('chrome', spot(...lean(path[i])), spot(...lean(path[i + 1])), 0.02);
    if (kit.fine) kit.rod('chrome', spot(...path[i + 1]), spot(...lean(path[i + 1])), 0.018);
  }
  const pane = surface(position, new Array((position.length / 3) * 2).fill(0), index);
  pane.computeVertexNormals();
  kit.add('saloon', pane);
}

function parasol(kit: CoachKit, [x, y, z]: Point, radius: number, tall: number) {
  kit.rod('pearl', spot(x, y, z), spot(x, y + tall, z), 0.022);
  const [panels, rim, tip] = [8, y + tall - 0.3, spot(x, y + tall, z)];
  const at = (turn: number, r: number, h: number) => spot(x + Math.cos(turn) * r, h, z + Math.sin(turn) * r);
  for (let i = 0; i < panels; i++) {
    const [a, b] = [(i / panels) * Math.PI * 2, ((i + 1) / panels) * Math.PI * 2];
    const corners = [tip, at(b, radius, rim), at(a, radius, rim), at(b, radius, rim - 0.1), at(a, radius, rim - 0.1)];
    const position = corners.flatMap((corner) => corner.toArray());
    const front = [0, 1, 2, 2, 1, 3, 2, 3, 4];
    for (const index of [front, [...front].reverse()]) {
      const panel = surface([...position], new Array(10).fill(0), index);
      panel.computeVertexNormals();
      kit.trim(i % 2 ? 'pearl' : 'pink', panel);
    }
  }
  if (kit.fine) kit.trim('pink', new THREE.SphereGeometry(0.045, 10, 7).translate(x, y + tall + 0.03, z));
}

function furniture(kit: CoachKit) {
  const { fine } = kit;
  kit.box('pink', [1.12, 0.3, 0.44], [-0.62, DECK + 0.15, -3.52], { round: 0.03 });
  kit.box('pearl', [1.12, 0.13, 0.46], [-0.62, DECK + 0.36, -3.51], { round: 0.05 });
  kit.box('pink', [1.12, 0.52, 0.1], [-0.62, DECK + 0.6, -3.72], { round: 0.04, turn: [-0.12, 0, 0] });

  for (const x of [0.78, 0.15]) {
    const [seat, tilt, long] = [SUN + 0.27, 0.72, 0.68];
    kit.box('pink', [0.56, 0.05, 1.2], [x, seat, -0.12], { round: 0.02 });
    kit.box('pearl', [0.52, 0.09, 1.2], [x, seat + 0.07, -0.12], { round: 0.04 });
    const back = (lift: number): Point => [
      x,
      seat + (Math.sin(tilt) * long) / 2 + Math.cos(tilt) * lift,
      -0.72 - (Math.cos(tilt) * long) / 2 + Math.sin(tilt) * lift,
    ];
    kit.box('pink', [0.56, 0.05, long], back(0), { round: 0.02, turn: [tilt, 0, 0] });
    kit.box('pearl', [0.52, 0.09, long], back(0.07), { round: 0.04, turn: [tilt, 0, 0] });
    if (fine)
      for (const [dx, z] of [
        [-0.24, 0.4],
        [0.24, 0.4],
        [-0.24, -0.66],
        [0.24, -0.66],
      ])
        kit.rod('chrome', spot(x + dx, SUN, z), spot(x + dx, seat, z), 0.016);
  }
  parasol(kit, [0.465, SUN, -0.78], 0.95, 2.2);

  kit.box('pearl', [1.02, 0.68, 0.3], [0.5, SUN + 0.34, 1.2], { round: 0.06 });
  kit.box('pink', [1.04, 0.05, 0.42], [0.5, SUN + 0.73, 1.16], { round: 0.02, turn: [-0.35, 0, 0] });

  for (const x of [-0.36, 0.36])
    kit.box('pearl', [0.6, 0.11, 1.3], [x, 1.08, 2.42], { round: 0.05, turn: [-0.085, 0, 0] });
}

function fittings(kit: CoachKit) {
  const { fine } = kit;
  const pole = [spot(0.62, DECK, -3.84), spot(0.62, 2.75, -4.02)] as const;
  kit.rod('chrome', ...pole, 0.018);
  for (const side of SIDES) {
    const flag = new THREE.PlaneGeometry(0.6, 0.36, fine ? 7 : 1, 1);
    const { position } = flag.attributes;
    for (let i = 0; i < position.count; i++) {
      const out = side === 1 ? 0.3 - position.getX(i) : 0.3 + position.getX(i);
      position.setZ(i, side * Math.sin(out * 9) * out * 0.09);
    }
    flag.computeVertexNormals();
    flag.rotateY((side * Math.PI) / 2).translate(0.62, 2.52, -4.3);
    kit.add('prints', dreamPrints.printed(flag, 'flag'));
  }
  kit.trim('pearl', heartPart(0.13, 0.03, fine), YACHT_HULL.seat('rear', 0, 0.68, 0.01));
  const board = (face: 'left' | 'right' | 'rear', a0: number, a1: number, b: number, tall: number) => {
    const line = rounded(rectangle(a0, b - tall / 2, a1, b + tall / 2), 0.05, 2, 1);
    kit.add('prints', dreamPrints.printed(YACHT_HULL.patch(face, line, 0.012, fine ? 3 : 1), 'dreamboat'));
  };
  for (const side of SIDES) board(flank(side), 0.9, 2.1, 0.6, 0.25);
  board('rear', -0.55, 0.55, 0.36, 0.23);
  const bow = YACHT_HULL.at('top', 0, 3.6);
  kit.lamp(
    { layer: 'lamps', lens: 'headlamp', bezel: 'chrome', radius: 0.09 },
    new THREE.Matrix4().setPosition(bow.x, bow.y + 0.12, bow.z)
  );
}

export function yachtBody(kit: CoachKit) {
  hull(kit);
  cabin(kit);
  decks(kit);
  rails(kit);
  windscreen(kit);
  furniture(kit);
  fittings(kit);
}

export const YACHT_VIEW: CabinPlan = {
  key: 'yacht',
  halfWidth: 1.0,
  rear: -1.6,
  front: 1.4,
  decks: [[0.95, 1.95]],
  aisle: 0.6,
  rows: [0.6, 1.1],
  lining: 0xf3c4d8,
  ceiling: 0xfff4f8,
  upholstery: '#e85a9c',
  lit: true,
  riders: 0,
};

export function yachtClosed(kit: CoachKit) {
  const glazier = new Glazier(kit, YACHT_VIEW);
  for (const pane of YACHT_PANES) glazier.pane(YACHT_CABIN, pane.face, outlineOf(pane, kit.fine), 0, 1);
  const [left, right] = HATCH.x;
  const door = new THREE.PlaneGeometry(right - left, YACHT.ceiling - FLOOR).rotateY(Math.PI);
  glazier.sheet(door.translate((left + right) / 2, (YACHT.ceiling + FLOOR) / 2, AFT + 0.03), false);
}
