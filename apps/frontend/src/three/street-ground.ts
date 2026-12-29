import type { Direction } from './directions';
import type { DistrictLook, Dressing } from './district-look';
import { boxJunction, zebra } from './road-markings';
import { groundMark } from './street-decals';
import { type Point, type Shade, type StreetKit, shade, tinted } from './street-kit';
import {
  ALL_DIRS,
  armSideQuadrant,
  BUILDING_LINE,
  FRONTAGE,
  PAVEMENT_Y,
  QUADRANTS,
  type Quadrant,
  quadrantDirs,
  ROAD_HALF,
  rotYForDirection,
  SIDE_STREET,
} from './street-plan';
import {
  bendOf,
  hasSideStreet,
  mouthOf,
  onRiver,
  PAST_END,
  roundTheBend,
  STREET_END,
  type StreetSite,
  terraceFrom,
} from './street-site';

export const QUAY = FRONTAGE;

const ROAD_Y = 0.01;
const PAINT_Y = 0.018;
const BASE_Y = 0.004;
const KERB_TOP = PAVEMENT_Y + 0.008;
const KERB_WIDTH = 0.24;
const DROPPED = ROAD_Y + 0.014;
const GRANITE = 0x9a958b;
const MORTAR = 0x35322d;
const YELLOW = 0xe2bd3e;
type Plan = readonly [number, number];

const WIDE = FRONTAGE + 3.4;
const NARROW = BUILDING_LINE + 0.3;
const TURN = 1.7;
const TURN_STEPS = { fine: 8, plain: 4 };
const STONE = 0.92;
const STONES_UNTIL = SIDE_STREET.from;
const GUTTER = 0.34;
const FAR_SIDE = 60;
const LINES_FROM = 5.4;
const HORIZON = 150;
export const COURT_DEPTH = 24;
const PAVED = COURT_DEPTH + 0.5;
/** As far as the houses at the back of a court go. Next to a low station all of the ground up to there shows. */
const OPEN_CORNER = 20;

const dampness = ({ wet }: DistrictLook) => (wet ? 0.58 : 0.84);
const stoneTone = (kit: StreetKit, damp: number) =>
  tinted(GRANITE, kit.fine ? damp * (0.86 + 0.24 * kit.extra()) : damp);

/** Order matters: going from the first point to the second, the road lies on the right. */
function kerb(kit: StreetKit, damp: number, [x0, z0]: Plan, [x1, z1]: Plan, drop = false) {
  const length = Math.hypot(x1 - x0, z1 - z0);
  const [dx, dz] = [(x1 - x0) / length, (z1 - z0) / length];
  const [nx, nz] = [dz, -dx];
  const top = drop ? DROPPED : KERB_TOP;
  const stones = kit.fine && length < STONES_UNTIL ? Math.max(1, Math.round(length / STONE)) : 1;
  const joint = stones > 1 ? 0.012 : 0;
  const each = length / stones;
  const run = each - joint;
  if (joint) {
    const all: Point = [dx * length, 0, dz * length];
    const [y, back] = [top - 0.014, KERB_WIDTH - 0.05];
    kit.sheet('trim', MORTAR, [x0 + nx * 0.03, 0, z0 + nz * 0.03], all, [nx * 0.02, y, nz * 0.02]);
    kit.sheet('trim', MORTAR, [x0 + nx * 0.05, y, z0 + nz * 0.05], all, [nx * back, 0, nz * back]);
  }
  if (!drop) {
    const lean: Point = [nx * 0.02, top, nz * 0.02];
    const thick = KERB_WIDTH - 0.02;
    const end = tinted(GRANITE, damp);
    kit.sheet('trim', end, [x1, 0, z1], [nx * thick, 0, nz * thick], lean);
    kit.sheet('trim', end, [x0 + nx * thick, 0, z0 + nz * thick], [-nx * thick, 0, -nz * thick], lean);
  }
  for (let i = 0; i < stones; i++) {
    const tone: Shade = stoneTone(kit, damp);
    const [x, z] = [x0 + dx * each * i, z0 + dz * each * i];
    const across: Point = [dx * run, 0, dz * run];
    kit.sheet('trim', tinted(0xffffff, 0.78).multiply(shade(tone)), [x, 0, z], across, [
      nx * 0.02,
      top - 0.012,
      nz * 0.02,
    ]);
    kit.sheet('trim', tone, [x + nx * 0.02, top - 0.012, z + nz * 0.02], across, [nx * 0.03, 0.012, nz * 0.03]);
    kit.sheet('trim', tone, [x + nx * 0.05, top, z + nz * 0.05], across, [
      nx * (KERB_WIDTH - 0.05),
      drop ? PAVEMENT_Y - DROPPED : 0,
      nz * (KERB_WIDTH - 0.05),
    ]);
  }
}

function quoin(kit: StreetKit, damp: number) {
  const middle = ROAD_HALF + KERB_WIDTH / 2;
  kit.slab('trim', stoneTone(kit, damp), [middle, KERB_TOP / 2, middle], [KERB_WIDTH, KERB_TOP, KERB_WIDTH]);
}

const CORNER_YAW: Record<Quadrant, number> = { SE: 0, NE: Math.PI / 2, NW: Math.PI, SW: -Math.PI / 2 };

function pavementWidth(site: StreetSite, q: Quadrant): number {
  if (site.scene.has(q)) return NARROW;
  return onRiver(site, q) ? QUAY : WIDE;
}

function arc(radius: number, steps: number): Plan[] {
  const middle = ROAD_HALF + TURN;
  return Array.from({ length: steps + 1 }, (_, i) => {
    const angle = ((i / steps) * Math.PI) / 2;
    return [middle - Math.sin(angle) * radius, middle - Math.cos(angle) * radius];
  });
}

function streetCorner(kit: StreetKit, look: DistrictLook, site: StreetSite, q: Quadrant) {
  const wide = pavementWidth(site, q);
  const [vertical, horizontal] = quadrantDirs(q);
  const [ahead, aside] = CORNER_YAW[q] % Math.PI === 0 ? [vertical, horizontal] : [horizontal, vertical];
  const alongX = mouthOf(site, aside) === 'road';
  const alongZ = mouthOf(site, ahead) === 'road';
  const steps = kit.fine ? TURN_STEPS.fine : TURN_STEPS.plain;
  kit.at(0, 0, 0, CORNER_YAW[q], () => {
    if (!alongX || !alongZ) {
      kit.floor('paving', look.paving, ROAD_HALF, ROAD_HALF, wide, wide, PAVEMENT_Y);
      if (alongX) kerb(kit, dampness(look), [wide, ROAD_HALF], [ROAD_HALF, ROAD_HALF]);
      if (alongZ) kerb(kit, dampness(look), [ROAD_HALF, ROAD_HALF], [ROAD_HALF, wide]);
      if (!alongX && !alongZ && !site.scene.has(q)) quoin(kit, dampness(look));
      return;
    }
    const edge = arc(TURN, steps);
    const inside = ROAD_HALF + KERB_WIDTH;
    const paved: Plan[] = [[wide, wide], [wide, inside], ...arc(TURN - KERB_WIDTH, steps), [inside, wide]];
    kit.ground(
      'paving',
      look.paving,
      paved.map(([x, z]) => [x, PAVEMENT_Y, z])
    );
    kit.ground(
      'road',
      look.road,
      ([[ROAD_HALF, ROAD_HALF], ...[...edge].reverse()] satisfies Plan[]).map(([x, z]) => [x, ROAD_Y, z])
    );
    kerb(kit, dampness(look), [wide, ROAD_HALF], [ROAD_HALF + TURN, ROAD_HALF]);
    for (let i = 0; i < steps; i++) kerb(kit, dampness(look), edge[i], edge[i + 1], true);
    kerb(kit, dampness(look), [ROAD_HALF, ROAD_HALF + TURN], [ROAD_HALF, wide]);
    if (kit.fine && look.markings !== 'none') tactileSlabs(kit);
  });
}

function tactileSlabs(kit: StreetKit) {
  const size = 0.4;
  kit.at(ROAD_HALF + 1.32, 0, ROAD_HALF + 1.32, Math.PI / 4, () => {
    for (let i = -3; i < 3; i++) {
      for (let j = -1; j < 1; j++) {
        const tone = tinted(0xa88f63, 0.86 + 0.2 * kit.extra());
        const at = [(i + 0.5) * size, PAVEMENT_Y + 0.004, (j + 0.5) * size] as const;
        groundMark(kit, 'blister', at, [size, size], 0, tone);
      }
    }
  });
}

function sidePavement(kit: StreetKit, look: DistrictLook, side: 1 | -1, wide: number, from: number, to: number) {
  const [a, b] = [side * ROAD_HALF, side * wide];
  kit.floor('paving', look.paving, Math.min(a, b), from, Math.max(a, b), to, PAVEMENT_Y);
  const edge = (z0: number, z1: number) =>
    side > 0 ? kerb(kit, dampness(look), [a, z0], [a, z1]) : kerb(kit, dampness(look), [a, z1], [a, z0]);
  if (from < STONES_UNTIL && to > STONES_UNTIL) {
    edge(from, STONES_UNTIL);
    edge(STONES_UNTIL, to);
  } else edge(from, to);
}

function sideStreet(kit: StreetKit, look: DistrictLook, side: 1 | -1) {
  const [a, b, far] = [ROAD_HALF, FRONTAGE, FAR_SIDE].map((x) => side * x);
  const { from, to } = SIDE_STREET;
  const span = [Math.min(b, far), Math.max(b, far)];
  kit.floor('road', look.road, Math.min(a, far), from, Math.max(a, far), to, ROAD_Y);
  kit.floor('paving', look.paving, span[0], from, span[1], from + 1.4, PAVEMENT_Y);
  kit.floor('paving', look.paving, span[0], to - 1.4, span[1], to, PAVEMENT_Y);
  kerb(kit, dampness(look), [span[0], from + 1.4], [span[1], from + 1.4]);
  kerb(kit, dampness(look), [span[1], to - 1.4], [span[0], to - 1.4]);
}

function armSide(kit: StreetKit, look: DistrictLook, site: StreetSite, dir: Direction, side: 1 | -1) {
  const wide = pavementWidth(site, armSideQuadrant(dir, side));
  const from = terraceFrom(site, dir, side);
  const crossed = hasSideStreet(from);
  let z = wide;
  if (wide !== WIDE) {
    const until = from === null ? STREET_END : from - 0.2;
    sidePavement(kit, look, side, wide, z, until);
    z = until;
  }
  if (from !== null) {
    if (crossed) {
      sidePavement(kit, look, side, WIDE, z, SIDE_STREET.from);
      sideStreet(kit, look, side);
      z = SIDE_STREET.to;
    }
    sidePavement(kit, look, side, WIDE, z, STREET_END);
  }
  const edge = side * ROAD_HALF;
  for (const [start, end] of crossed
    ? [
        [ROAD_HALF, SIDE_STREET.from],
        [SIDE_STREET.to, STREET_END],
      ]
    : [[ROAD_HALF, STREET_END]]) {
    const strip = (layer: 'road' | 'trim', colour: Shade, near: number, width: number, z0: number, y: number) => {
      const [p, q] = [edge - side * near, edge - side * (near + width)];
      kit.floor(layer, colour, Math.min(p, q), z0, Math.max(p, q), end, y);
    };
    strip('road', tinted(look.road, 0.6), 0, GUTTER, start === ROAD_HALF ? ROAD_HALF + TURN : start, ROAD_Y + 0.003);
    if (look.markings) continue;
    for (const near of [0.27, 0.49]) strip('trim', YELLOW, near, 0.1, start + LINES_FROM, PAINT_Y - 0.001);
  }
}

function roadArm(kit: StreetKit, look: DistrictLook, site: StreetSite, dir: Direction, nodeId: number) {
  kit.floor('road', look.road, -ROAD_HALF, ROAD_HALF, ROAD_HALF, STREET_END, ROAD_Y);
  for (const side of [-1, 1] as const) armSide(kit, look, site, dir, side);
  if (look.markings !== 'none') {
    for (let z = ROAD_HALF + 6; z < STREET_END; z += 4.4) kit.floor('trim', 0xe8e4d8, -0.08, z, 0.08, z + 2.2, PAINT_Y);
    zebra(kit);
  }
  const turn = bendOf(site, nodeId, dir);
  const steps = turn === 0 ? 1 : 5;
  const rib = (i: number, half: number): Point[] => {
    const { x, z, yaw } = roundTheBend(turn, (i / steps) * PAST_END);
    return [-half, half].map((side) => [x + Math.cos(yaw) * side, ROAD_Y, z - Math.sin(yaw) * side]);
  };
  for (let i = 0; i < steps; i++) {
    const [[a, b], [d, c]] = [rib(i, ROAD_HALF), rib(i + 1, ROAD_HALF)];
    kit.ground('road', look.road, [a, d, c, b]);
    const [[e, f], [h, g]] = [rib(i, WIDE), rib(i + 1, WIDE)];
    kit.ground('paving', look.paving, [e, h, d, a]);
    kit.ground('paving', look.paving, [b, c, g, f]);
  }
}

interface GroundPlan {
  nodeId: number;
  setBack: (dir: Direction) => number;
  waterside?: Dressing['waterside'];
}

export function layGround(
  kit: StreetKit,
  look: DistrictLook,
  site: StreetSite,
  { nodeId, setBack, waterside }: GroundPlan
) {
  const { basin, quays } = waterside ?? { basin: PAVED, quays: PAVED };
  const { paving, road } = look;
  kit.floor('road', road, -ROAD_HALF, -ROAD_HALF, ROAD_HALF, ROAD_HALF, ROAD_Y);
  if (site.roads.length > 2 && site.scene.size === 0 && !look.markings) boxJunction(kit);
  const base = tinted(paving, 0.8);
  for (const q of QUADRANTS) {
    streetCorner(kit, look, site, q);
    const wet = onRiver(site, q) || (waterside && quadrantDirs(q).some((dir) => mouthOf(site, dir) === 'court'));
    if (wet) continue;
    kit.at(0, 0, 0, CORNER_YAW[q], () => kit.floor('paving', base, ROAD_HALF, ROAD_HALF, HORIZON, HORIZON, BASE_Y));
  }
  for (const dir of ALL_DIRS) {
    const mouth = mouthOf(site, dir);
    kit.at(0, 0, 0, rotYForDirection(dir), () => {
      if (mouth === 'road') return roadArm(kit, look, site, dir, nodeId);
      kerb(kit, dampness(look), [ROAD_HALF, ROAD_HALF], [-ROAD_HALF, ROAD_HALF], mouth === 'scene');
      if (mouth === 'scene') return kit.floor('paving', base, -ROAD_HALF, ROAD_HALF, ROAD_HALF, HORIZON, BASE_Y);
      if (mouth === 'river') return kit.floor('paving', paving, -ROAD_HALF, ROAD_HALF, ROAD_HALF, QUAY, PAVEMENT_Y);
      if (!waterside) kit.floor('paving', base, -ROAD_HALF, ROAD_HALF, ROAD_HALF, HORIZON, BASE_Y);
      const back = setBack(dir);
      kit.floor('paving', paving, -ROAD_HALF, ROAD_HALF, ROAD_HALF, basin + back, PAVEMENT_Y);
      for (const side of [-1, 1] as const) {
        const wide = pavementWidth(site, armSideQuadrant(dir, side));
        const [a, b] = [side * ROAD_HALF, side * (back ? OPEN_CORNER : Math.min(wide, FRONTAGE + 2))];
        kit.floor('paving', paving, Math.min(a, b), wide, Math.max(a, b), quays + back, PAVEMENT_Y);
      }
    });
  }
}
