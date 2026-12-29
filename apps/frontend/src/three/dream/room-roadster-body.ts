import * as THREE from 'three';
import { cell } from '../vehicle-atlas';
import { type CoachKit, chamfered } from '../vehicle-coach';
import { paintPlace } from '../vehicle-paint';
import { every, rectangle, rounded, type ShellFace, surface } from '../vehicle-shell';
import { flank, heartPart, SIDES, turnedOver } from './room-bodywork';
import {
  COCKPIT,
  ROADSTER,
  ROADSTER_ARCHES,
  ROADSTER_DOOR,
  ROADSTER_FLOOR,
  ROADSTER_PLAN,
  ROADSTER_SEAT,
  ROADSTER_SILL,
  ROADSTER_STEERING,
  ROADSTER_WHEEL,
} from './room-roadster-plan';

const { half: HALF, rear: REAR, front: FRONT } = COCKPIT;
const { rear: DOOR_REAR, front: DOOR_FRONT, low: DOOR_LOW } = ROADSTER_DOOR;
const [FLOOR, SEAT] = [ROADSTER_FLOOR, ROADSTER_FLOOR + ROADSTER_SEAT];
const WAIST = 0.94;
const LINED = 0.912;
const spot = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export function wingMirror(side: 1 | -1) {
  const root = ROADSTER.at(flank(side), 0.66, 0.88);
  return { root, head: root.clone().add(spot(side * 0.12, 0.13, 0)) };
}

const inDoor = (face: ShellFace, a: number, b: number) =>
  face === 'left'
    ? a > DOOR_REAR && a < DOOR_FRONT && b > DOOR_LOW
    : face === 'top' && a > HALF && b > DOOR_REAR && b < DOOR_FRONT;

/** Where on the flat side a point has to be cut to come out at `z` and `y` once the body is bent. */
function unbent(z: number, y: number): [number, number] {
  let [a, b] = [z, y];
  for (let i = 0; i < 6; i++) {
    const bent = ROADSTER.at('left', a, b);
    a += z - bent.z;
    b += y - bent.y;
  }
  return [a, b];
}

const rims = new Map<number, [number, number][][]>();

/** Round after bending, or the body would close in on the tyres towards both ends. */
function wheelRims(steps: number) {
  const known = rims.get(steps);
  if (known) return known;
  const made = ROADSTER_ARCHES.map(({ z, y, radius }) =>
    every(0, steps, 1).map((i) => {
      const turn = Math.PI * (1 - i / steps);
      return unbent(z + radius * Math.cos(turn), y + radius * Math.sin(turn));
    })
  );
  rims.set(steps, made);
  return made;
}

function hemOver(edges: readonly [number, number][][], at: number) {
  for (const rim of edges) {
    const next = rim.findIndex(([a]) => a >= at);
    if (next < 0 || at < rim[0][0]) continue;
    const [[a0, b0], [a1, b1]] = [rim[Math.max(0, next - 1)], rim[next]];
    return a1 > a0 ? THREE.MathUtils.mapLinear(at, a0, a1, b0, b1) : b1;
  }
  return ROADSTER_SILL;
}

function cutOf(fine: boolean, hole: (face: ShellFace, a: number, b: number) => boolean) {
  const edges = wheelRims(fine ? 14 : 8);
  return ROADSTER.skin({
    x: [-HALF, HALF, ...(fine ? [-0.4, -0.2, 0, 0.2, 0.4] : [0])],
    y: fine ? [DOOR_LOW, 0.46, 0.58, 0.72] : [DOOR_LOW, 0.6],
    z: [
      ...edges.flatMap((rim) => [rim[0][0] - 0.004, ...rim.map(([a]) => a), rim[rim.length - 1][0] + 0.004]),
      ...[REAR, FRONT, DOOR_REAR, DOOR_FRONT],
      ...(fine ? [-0.14, 0.22, -2, 2] : []),
    ],
    curve: fine ? 4 : 2,
    hem: (z) => hemOver(edges, z),
    hemTop: 0.8,
    hole,
    sheet: paintPlace(ROADSTER_PLAN),
  });
}

function edge(z: number, facing: 1 | -1) {
  const half = ROADSTER.spec.width / 2;
  const flanks = every(DOOR_LOW, WAIST, 0.1).map((y) => ROADSTER.at('left', z, y));
  const tops = [half, (half + HALF) / 2, HALF].map((x) => ROADSTER.at('top', x, z));
  const line = [...flanks, ...tops].map(({ x, y }) => new THREE.Vector2(x, y - 0.002));
  const cap = new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(HALF, DOOR_LOW), ...line]));
  return (facing === 1 ? cap : turnedOver(cap)).translate(0, 0, z);
}

const STRIP = 0.6;

function chromeLine(kit: CoachKit, side: 1 | -1, from: number, to: number) {
  const pieces = Math.ceil((to - from) / (kit.fine ? 0.25 : 1));
  const line = every(0, pieces, 1).map((i): [number, number] => [from + ((to - from) * i) / pieces, STRIP]);
  kit.trim('chrome', ROADSTER.bead(flank(side), line, 0.016, { sides: 4 }));
}

function chromeLines(kit: CoachKit, side: 1 | -1) {
  const [front, rear] = ROADSTER_ARCHES.map(({ z, y, radius }) => {
    const reach = Math.sqrt(radius ** 2 - (STRIP - y) ** 2);
    return [unbent(z - reach, STRIP)[0], unbent(z + reach, STRIP)[0]];
  });
  chromeLine(kit, side, -2.05, rear[0]);
  if (side > 0) {
    chromeLine(kit, side, rear[1], DOOR_REAR - 0.01);
    chromeLine(kit, side, DOOR_FRONT + 0.01, front[0]);
  } else chromeLine(kit, side, rear[1], front[0]);
  chromeLine(kit, side, front[1], 2.08);
}

const edging = (kit: CoachKit, line: readonly [number, number][]) =>
  kit.trim('chrome', ROADSTER.bead('top', line, 0.02, { sides: 5 }));

function tub(kit: CoachKit) {
  const { fine } = kit;
  kit.add(
    'paint',
    cutOf(fine, (face, a, b) => (face === 'top' && Math.abs(a) < HALF && b > REAR && b < FRONT) || inDoor(face, a, b))
  );
  kit.box('underside', [1.12, 0.1, 4.1], [0, 0.26, 0]);
  const [length, middle] = [FRONT + 0.16 - REAR, (FRONT + 0.16 + REAR) / 2];
  kit.box('blush', [HALF * 2 + 0.24, 0.03, length], [0, FLOOR - 0.015, middle]);
  const [tall, up] = [LINED - FLOOR, (LINED + FLOOR) / 2];
  kit.box('pearl', [0.05, tall, length], [-HALF - 0.015, up, middle]);
  const behind = DOOR_REAR - 0.01 - REAR + 0.05;
  kit.box('pearl', [0.05, tall, behind], [HALF + 0.015, up, DOOR_REAR - 0.01 - behind / 2]);
  kit.box('pearl', [HALF * 2, tall, 0.05], [0, up, REAR - 0.02]);
  kit.box('blush', [HALF * 2 + 0.2, tall, 0.03], [0, up, FRONT + 0.16]);
  kit.trim('pink', edge(DOOR_REAR - 0.001, 1));
  kit.trim('pink', edge(DOOR_FRONT + 0.001, -1));
  kit.box('chrome', [0.2, 0.014, DOOR_FRONT - DOOR_REAR], [0.79, DOOR_LOW + 0.004, (DOOR_FRONT + DOOR_REAR) / 2]);

  edging(kit, [
    [-HALF, REAR],
    [-HALF, 0],
    [-HALF, FRONT],
  ]);
  edging(kit, [
    [HALF, REAR],
    [HALF, DOOR_REAR - 0.01],
  ]);
  for (const z of [REAR - 0.02, FRONT + 0.02])
    edging(
      kit,
      every(-HALF, HALF, HALF / 2).map((x) => [x, z])
    );
}

function seats(kit: CoachKit) {
  const { fine } = kit;
  const bench = (x: number, z: number, wide: number, lean: number) => {
    kit.box('pearl', [wide, SEAT - FLOOR - 0.02, 0.46], [x, (SEAT + FLOOR - 0.02) / 2, z], { round: 0.05 });
    kit.box('pearl', [wide, 0.56, 0.13], [x, SEAT + 0.24, z - 0.27], { round: 0.055, turn: [lean, 0, 0] });
  };
  for (const x of [-0.34, 0.34]) bench(x, -0.04, 0.55, -0.2);
  bench(0, -0.78, 1.24, -0.12);
  kit.box('pearl', [0.12, 0.2, 0.62], [0, FLOOR + 0.1, 0.02], { round: 0.03 });

  kit.box('pearl', [HALF * 2, 0.26, 0.1], [0, 0.79, 0.54], { round: 0.03 });
  kit.box('pink', [HALF * 2 + 0.02, 0.07, 0.24], [0, 0.925, 0.52], { round: 0.03 });
  const { at, radius, thick, tilt: lean } = ROADSTER_STEERING;
  const [x, y, z] = at;
  const tilt = new THREE.Matrix4().makeRotationX(lean).setPosition(x, y, z);
  kit.trim('pink', new THREE.TorusGeometry(radius, thick, fine ? 7 : 4, fine ? 24 : 12), tilt);
  kit.rod('chrome', spot(x, y, z), spot(x, 0.78, 0.5), 0.02);
  for (const turn of fine ? [0.35, Math.PI - 0.35, -Math.PI / 2] : [-Math.PI / 2])
    kit.trim('chrome', new THREE.BoxGeometry(0.16, 0.02, 0.01).translate(0.08, 0, 0).rotateZ(turn), tilt);
  if (fine) kit.trim('pearl', heartPart(0.055, 0.02, fine).translate(0, 0, -0.024), tilt);
}

function trim(kit: CoachKit) {
  const { fine } = kit;
  const edges = wheelRims(fine ? 14 : 8);
  for (const side of SIDES) {
    for (const [i, { z, y, radius }] of ROADSTER_ARCHES.entries()) {
      kit.well(side, z, y, radius, (at, up) => ROADSTER.at('left', ...unbent(at, up)).x - 0.003, 0.56, ROADSTER_SILL);
      const [[from], [to]] = [edges[i][0], edges[i][edges[i].length - 1]];
      const lip: [number, number][] = [[from, ROADSTER_SILL], ...edges[i], [to, ROADSTER_SILL]];
      kit.trim('chrome', ROADSTER.bead(flank(side), lip, 0.011, { sides: fine ? 4 : 3 }));
      kit.wheel({ side, at: [side * ROADSTER_WHEEL.x, y, z], ...ROADSTER_WHEEL, rim: 'wireRim', rimShare: 0.68 });
    }
    const headlamp = ROADSTER.seat('front', side * 0.58, 0.68, 0.02);
    kit.lamp({ layer: 'lamps', lens: 'headlamp', bezel: 'chrome', radius: 0.12 }, headlamp);
    const tail = ROADSTER.seat('rear', side * 0.7, 0.76, 0.02);
    kit.lamp({ layer: 'lamps', lens: 'tail', bezel: 'chrome', radius: 0.07 }, tail);
    kit.lamp(
      { layer: 'parts', lens: 'clear', bezel: 'chrome', radius: 0.045 },
      ROADSTER.seat('rear', side * 0.7, 0.58, 0.02)
    );
    const { root, head } = wingMirror(side);
    kit.rod('chrome', root, head, 0.011);
    kit.box('chrome', [0.15, 0.1, 0.06], [head.x, head.y, head.z], { round: 0.03 });
  }
  for (const side of SIDES) chromeLines(kit, side);
  handle(kit, -1);
  for (const face of ['front', 'rear'] as const) {
    const bar = every(-0.82, 0.82, fine ? 0.205 : 0.41).map((x): [number, number] => [x, 0.4]);
    kit.trim('chrome', ROADSTER.bead(face, bar, 0.055, { sides: fine ? 8 : 4, lift: 0.07 }));
    if (!fine) continue;
    for (const x of [-0.42, 0.42])
      kit.trim('chrome', chamfered(0.06, 0.2, 0.08, 0.025), ROADSTER.seat(face, x, 0.42, 0.11));
  }
  kit.add('parts', cell(ROADSTER.patch('front', rounded(rectangle(-0.36, 0.54, 0.36, 0.7), 0.05, 2), 0.01), 'mesh'));
  kit.trim('pearl', heartPart(0.09, 0.03, fine), ROADSTER.seat('front', 0, 0.8, 0.01));
  kit.trim('pearl', heartPart(0.08, 0.03, fine), ROADSTER.seat('rear', 0, 0.78, 0.01));
  kit.trim('gloss', chamfered(0.6, 0.15, 0.03, 0.012), ROADSTER.seat('rear', 0, 0.55, 0.01));
}

const handle = (kit: CoachKit, side: 1 | -1) =>
  kit.trim('chrome', chamfered(0.17, 0.03, 0.03, 0.01), ROADSTER.seat(flank(side), -0.36, 0.76, 0.02));

function windscreen(kit: CoachKit) {
  const corners = [
    [-0.74, 0.93, 0.66],
    [0.74, 0.93, 0.66],
    [0.67, 1.48, 0.38],
    [-0.67, 1.48, 0.38],
  ] as const;
  const frame = corners.map((corner) => new THREE.Vector3(...corner));
  frame.forEach((from, i) => {
    kit.rod('chrome', from, frame[(i + 1) % 4], i === 0 ? 0.012 : 0.019);
  });
  const pane = surface(corners.flat(), [0, 0, 1, 0, 1, 1, 0, 1], [0, 1, 2, 0, 2, 3]);
  pane.computeVertexNormals();
  kit.add('saloon', pane);
}

export function roadsterBody(kit: CoachKit) {
  tub(kit);
  seats(kit);
  trim(kit);
  windscreen(kit);
}

export function roadsterLeaf(kit: CoachKit) {
  const { fine } = kit;
  kit.add(
    'paint',
    cutOf(fine, (face, a, b) => !inDoor(face, a, b))
  );
  const [from, to] = [DOOR_REAR + 0.008, DOOR_FRONT - 0.008];
  const [long, z] = [to - from, (from + to) / 2];
  kit.box('pearl', [0.05, LINED - DOOR_LOW - 0.01, long - 0.012], [HALF + 0.02, (LINED + DOOR_LOW + 0.01) / 2, z]);
  kit.trim('pink', edge(from, -1));
  kit.trim('pink', edge(to, 1));
  kit.box('pink', [0.18, 0.012, long - 0.012], [0.79, DOOR_LOW + 0.018, z]);
  chromeLine(kit, 1, from, to);
  handle(kit, 1);
  edging(kit, [
    [HALF, from],
    [HALF, z],
    [HALF, to],
  ]);

  const x = HALF - 0.012;
  kit.box('pink', [0.03, 0.24, long - 0.16], [x, 0.53, z], { round: 0.012 });
  kit.box('blush', [0.016, 0.16, long - 0.16], [x, 0.78, z], { round: 0.006 });
  if (!fine) return;
  kit.box('chrome', [0.03, 0.022, 0.16], [x - 0.014, 0.8, 0.3], { round: 0.009 });
  const inward = new THREE.Matrix4().makeRotationY(-Math.PI / 2);
  kit.trim('pearl', heartPart(0.075, 0.014, true), inward.clone().setPosition(x - 0.012, 0.53, z));
  kit.rod('chrome', spot(x - 0.01, 0.68, 0.06), spot(x - 0.03, 0.68, 0.06), 0.02);
  kit.rod('chrome', spot(x - 0.028, 0.68, 0.06), spot(x - 0.028, 0.72, -0.03), 0.007);
  kit.rod('pink', spot(x - 0.028, 0.72, -0.03), spot(x - 0.065, 0.72, -0.03), 0.011);
}
