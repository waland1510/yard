import * as THREE from 'three';
import { CloseUp } from './close-up';
import { AFT_DOOR, deckAt, FERRY_HULL, flank, SALOON, SIDE_DOOR, SIDES, type Side, WHEELHOUSE } from './ferry-plan';
import { type FerryPrint, ferryPrints } from './ferry-prints';
import { litPrints } from './print-book';
import { BOW_BENCH, GANGWAY } from './room-ferry';
import { dress } from './vehicle-assembly';
import type { Swatch } from './vehicle-atlas';
import { type CoachKit, coachwork, type Layer } from './vehicle-coach';
import { every, sweep } from './vehicle-shell';

type Spot = readonly [number, number, number];
const at = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const AFT = SALOON.spec.rear;
export const BUOY: Spot = [0.77, 1.44, AFT - 0.05];
const RAIL = 0.62;

/** Must match the posts of `deckRail` in vehicle-boats.ts. */
const post = (side: Side, z: number) =>
  FERRY_HULL.at(flank(side), z, FERRY_HULL.spec.top - 0.08).add(at(-side * 0.1, 0.05, 0));

function railing(kit: CoachKit, feet: readonly THREE.Vector3[], standing: readonly THREE.Vector3[]) {
  for (const foot of standing) kit.rod('steel', foot, foot.clone().setY(foot.y + RAIL), 0.018);
  for (const share of kit.fine ? [1, 0.5] : [1]) {
    const rail = feet.map((foot) => ({ at: foot.clone().setY(foot.y + RAIL * share), out: at(0, 1, 0) }));
    kit.trim('steel', sweep(rail, share === 1 ? 0.024 : 0.012, kit.fine ? 6 : 4));
  }
}

export function endRails(kit: CoachKit) {
  const across = every(1.2, -1.2, -0.6).map((x) => at(x, 0.975, -3.8));
  const port = post(1, GANGWAY.from);
  railing(kit, [port, ...across, post(-1, GANGWAY.from)], [port, ...across]);
  const ahead = kit.fine ? [3.22, 3.6, 3.92, 4.18] : [3, 4.18];
  const [left, right] = SIDES.map((side) => ahead.map((z) => post(side, z)));
  railing(kit, [...left, ...[...right].reverse()], [...left.slice(1), ...right.slice(1)]);
}

function coil(kit: CoachKit, [x, y, z]: Spot) {
  for (let i = 0; i < 4; i++) {
    const hemp = new THREE.TorusGeometry(0.17 - (i % 2) * 0.018 - i * 0.007, 0.024, 5, 14).rotateX(Math.PI / 2);
    kit.trim('lining', hemp.translate(x + (i % 2) * 0.008, y + 0.077 + i * 0.041, z));
  }
}

function sign(kit: CoachKit, name: FerryPrint, [x, y, z]: Spot, turn: number, size = 1) {
  const place = new THREE.Matrix4()
    .makeRotationY(turn)
    .scale(at(size, size, size))
    .setPosition(x, y, z);
  kit.add('prints', ferryPrints.printSheet(name), place);
}

function chain(kit: CoachKit, from: THREE.Vector3, to: THREE.Vector3, sag: number) {
  const links = every(0, 1, 0.2).map((t) => ({
    at: from
      .clone()
      .lerp(to, t)
      .add(at(0, -sag * (1 - (2 * t - 1) ** 2), 0)),
    out: at(0, 1, 0),
  }));
  kit.trim('gunmetal', sweep(links, 0.009, 4));
}

function crewOnly(kit: CoachKit, side: Side, z: number, facing: 1 | -1) {
  const [wall, rail] = [side * 1.18, post(side, z)];
  const high = rail.y + RAIL - 0.05;
  for (const lower of [0, 0.3]) chain(kit, at(wall, high - lower, z), at(rail.x, high - lower, z), 0.05);
  const board = at((wall + rail.x) / 2, high - 0.19, z);
  kit.box('white', [0.255, 0.085, 0.014], [board.x, board.y, board.z], { round: 0.004 });
  sign(kit, 'crew', [board.x, board.y, board.z + facing * 0.0085], facing > 0 ? 0 : Math.PI, 0.94);
}

function sternGear(kit: CoachKit) {
  const place = (x: number, y: number, lift: number) =>
    new THREE.Matrix4().makeRotationY(Math.PI).setPosition(x, y, AFT - lift);
  coil(kit, [0.98, 0.91, -3.52]);
  for (const [cx, cz] of [
    [0.55, -3.74],
    [-0.35, -3.76],
  ]) {
    kit.box('gunmetal', [0.1, 0.07, 0.07], [cx, 1.0, cz], { round: 0.01 });
    kit.rod('gunmetal', at(cx - 0.12, 1.055, cz), at(cx + 0.12, 1.055, cz), 0.018);
  }
  const pail = new THREE.CylinderGeometry(0.115, 0.085, 0.21, 16, 1, true).translate(0.98, 1.055, -2.74);
  kit.trim('red', pail);
  kit.trim('gloss', new THREE.CircleGeometry(0.108, 16).rotateX(-Math.PI / 2).translate(0.98, 1.13, -2.74));
  kit.trim('steel', new THREE.TorusGeometry(0.115, 0.007, 4, 16).rotateX(Math.PI / 2).translate(0.98, 1.16, -2.74));
  kit.trim('steel', new THREE.TorusGeometry(0.115, 0.005, 4, 10, Math.PI).rotateX(-0.9).translate(0.98, 1.16, -2.74));

  const buoy = at(...BUOY);
  for (let i = 0; i < 4; i++) {
    const band = new THREE.TorusGeometry(0.2, 0.0525, 9, 4, 0.34).rotateZ((i / 4) * Math.PI * 2 + 0.62);
    kit.trim('white', band, place(buoy.x, buoy.y, 0.05));
    const slack = new THREE.TorusGeometry(0.17, 0.007, 3, 7, 1.2).rotateZ((i / 4) * Math.PI * 2 + 0.98);
    kit.trim('lining', slack, new THREE.Matrix4().makeScale(1.58, 1.58, 1).premultiply(place(buoy.x, buoy.y, 0.05)));
  }

  for (const x of [AFT_DOOR.from - 0.14, AFT_DOOR.to + 0.14]) {
    const [low, high] = [at(x, 1.35, AFT - 0.075), at(x, 2.25, AFT - 0.075)];
    kit.rod('brass', low, high, 0.013);
    for (const end of [low, high]) kit.rod('brass', end.clone().setZ(AFT), end, 0.011);
  }
}

function bowGear(kit: CoachKit) {
  const { from, half } = BOW_BENCH;
  const seat = deckAt(from) + 0.44;
  for (let i = 0; i < 5; i++)
    kit.box('wood', [half * 2, 0.026, 0.062], [0, seat, from + 0.085 + i * 0.08], { round: 0.008 });
  for (const lift of [0.2, 0.33, 0.46])
    kit.box('wood', [half * 2, 0.08, 0.024], [0, seat + lift, from + 0.02], { round: 0.008 });
  for (const x of [-half + 0.1, half - 0.1]) {
    kit.box('gunmetal', [0.03, 0.42, 0.03], [x, seat - 0.22, from + 0.38]);
    kit.box('gunmetal', [0.03, 0.03, 0.42], [x, seat - 0.025, from + 0.22]);
    kit.box('gunmetal', [0.03, 0.96, 0.02], [x, seat + 0.04, from + 0.005]);
  }

  coil(kit, [-0.6, deckAt(3.05) - 0.02, 3.05]);
  const head = 3.98;
  const deck = deckAt(head);
  for (const x of [-0.1, 0.1]) {
    kit.box('wood', [0.09, 0.34, 0.09], [x, deck + 0.16, head], { round: 0.014 });
    kit.box('brass', [0.098, 0.018, 0.098], [x, deck + 0.335, head], { round: 0.006 });
  }
  kit.rod('gunmetal', at(-0.22, deck + 0.21, head), at(0.22, deck + 0.21, head), 0.017);
  for (let i = 0; i < 3; i++) {
    const turn = new THREE.TorusGeometry(0.1, 0.019, 5, 12).rotateX(Math.PI / 2).scale(1.55, 1, 0.78);
    kit.trim('lining', turn.translate(0, deck + 0.075 + i * 0.036, head));
  }

  const [ax, az] = [0.5, 3.12];
  const floor = deckAt(az) + 0.02;
  for (const z of [az - 0.22, az + 0.18]) kit.box('wood', [0.24, 0.07, 0.07], [ax, floor + 0.02, z], { round: 0.01 });
  const [ring, crown] = [at(ax, floor + 0.085, az - 0.4), at(ax, floor + 0.085, az + 0.3)];
  kit.rod('gunmetal', ring, crown, 0.024);
  kit.rod('gunmetal', at(ax - 0.17, floor + 0.09, az - 0.3), at(ax + 0.17, floor + 0.09, az - 0.3), 0.016);
  kit.trim('gunmetal', new THREE.TorusGeometry(0.045, 0.01, 5, 12).translate(ring.x, ring.y, ring.z - 0.04));
  const arms = every(-1.15, 1.15, 0.46).map((turn) => ({
    at: at(ax + Math.sin(turn) * 0.21, floor + 0.085, az + 0.09 + Math.cos(turn) * 0.21),
    out: at(0, 1, 0),
  }));
  kit.trim('gunmetal', sweep(arms, 0.021, 6));
  for (const side of SIDES)
    kit.box('gunmetal', [0.075, 0.018, 0.11], [ax + side * 0.19, floor + 0.09, az + 0.15], {
      round: 0.006,
      turn: [0, side * 0.5, 0],
    });

  const staff = at(0, deckAt(4.3), 4.3);
  kit.rod('white', staff, staff.clone().add(at(0, 1.05, 0.12)), 0.014);
  kit.trim('brass', new THREE.SphereGeometry(0.03, 8, 5).translate(0, staff.y + 1.08, 4.424));
}

function sideDoorGear(kit: CoachKit) {
  const { from, to, high } = SIDE_DOOR;
  const wall = (z: number, y: number, lift: number) => WHEELHOUSE.at('right', z, y, lift);
  const [fore, aft] = [wall(to + 0.05, high + 0.07, 0.055), wall(from - 0.05, high + 0.07, 0.055)];
  kit.rod('lining', fore, aft, 0.05);
  kit.rod('wood', wall(to + 0.07, high + 0.07, 0.055), wall(from - 0.07, high + 0.07, 0.055), 0.018);
  for (const t of [0.18, 0.82]) {
    const strap = new THREE.TorusGeometry(0.053, 0.007, 4, 12);
    kit.trim('leather', strap, new THREE.Matrix4().setPosition(fore.clone().lerp(aft, t)));
  }
  for (const z of [from - 0.07, to + 0.07]) {
    const [low, top] = [wall(z, 1.55, 0.05), wall(z, 2.5, 0.05)];
    kit.rod('brass', low, top, 0.013);
    for (const [y, end] of [
      [1.55, low],
      [2.5, top],
    ] as const)
      kit.rod('brass', wall(z, y, 0), end, 0.011);
  }
  kit.box('wood', [0.27, 0.13, 0.62], [-1.0, 0.985, (from + to) / 2], { round: 0.012 });
  kit.box('gunmetal', [0.2, 0.006, 0.54], [-1.0, 1.052, (from + to) / 2]);
}

export function deckGear(kit: CoachKit) {
  sternGear(kit);
  bowGear(kit);
  sideDoorGear(kit);
  for (const side of SIDES) {
    crewOnly(kit, side, AFT + 0.06, -1);
    crewOnly(kit, side, 1.02, 1);
  }
}

const HINGE = post(1, GANGWAY.from);
const LATCH = post(1, GANGWAY.to);
const LEAF = HINGE.distanceTo(LATCH) - 0.05;
const TURN = { shut: Math.atan2(LATCH.x - HINGE.x, LATCH.z - HINGE.z), open: -1.52 };

function leaf(kit: CoachKit) {
  const paint: Swatch = 'white';
  for (const y of [0.2, 0.41, RAIL]) kit.rod(paint, at(0, y, 0.03), at(0, y, LEAF), y === RAIL ? 0.02 : 0.014);
  for (const z of [0.03, LEAF]) kit.rod(paint, at(0, 0.17, z), at(0, RAIL + 0.02, z), 0.017);
  kit.box('red', [0.016, 0.14, 0.64], [0, 0.52, LEAF / 2], { round: 0.005 });
  sign(kit, 'gate', [-0.0095, 0.52, LEAF / 2], -Math.PI / 2);
  sign(kit, 'gap', [0.0095, 0.52, LEAF / 2], Math.PI / 2);
}

interface Gate {
  leaf: CloseUp;
  swing: (open: number) => void;
}

export const deckPrints = () => litPrints(ferryPrints.picture(), { night: 0.16, day: 0.04 });

export function hangGate(reach: number, fine: boolean, materials: Partial<Record<Layer, THREE.Material>>): Gate {
  const hinge = new THREE.Group();
  hinge.name = 'ferry-gate';
  hinge.position.copy(HINGE);
  const swing = (open: number) => {
    hinge.rotation.y = THREE.MathUtils.lerp(TURN.shut, TURN.open, open);
  };
  swing(1);
  const made = new CloseUp(reach, () => {
    dress(hinge, coachwork('ferry-gate', fine, leaf), materials);
    return [hinge];
  });
  return { leaf: made, swing };
}
