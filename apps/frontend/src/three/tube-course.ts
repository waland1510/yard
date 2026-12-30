import * as THREE from 'three';
import { type Footing, STEP_DOWN } from './footing';
import { createRoomFooting } from './room-footing';
import { FITTINGS, HALL } from './station-hall';
import { PLATFORM, platformSolids } from './tube-platform';
import { WELL } from './tube-rig';
import { SHAFT, SHAFT_SOLIDS, shaftFloor } from './tube-shaft';
import type { TrainPlan } from './tube-train';
import { block } from './vehicle-kit';

export type Spot = readonly [x: number, z: number];

const LANE = 1.85;
const AISLE = 0.05;
const { combs: COMBS, lanes: LANES } = SHAFT;
const ONTO_THE_RAMP = 0.3;
const BODY = 0.2;
const RAIL = { foot: WELL.x + SHAFT.rails.to - BODY, top: WELL.x + SHAFT.rails.from + BODY };
/** From the middle of the car: within this, the doors can shut behind one. */
export const ABOARD = 0.78;
export const ARCH = WELL.x + HALL.back;

const alongTheHouse = (z: number) => WELL.x + z;
const turned = ({ min, max }: THREE.Box3) =>
  block(WELL.x + min.z, WELL.y + min.y, -max.x, WELL.x + max.z, WELL.y + max.y, -min.x);

const HALL_BOXES = [
  block(-HALL.half, HALL.floor - 0.5, HALL.back, HALL.half, HALL.floor, 0.2),
  block(-HALL.half, 0, HALL.front - 0.06, HALL.half, HALL.ceiling, 0.2),
  ...[1, -1].map((side) => block(side * HALL.half, 0, HALL.back, side * (HALL.half + 0.4), HALL.ceiling, 0.2)),
  ...FITTINGS,
];
const STREET_DOORS = block(-1, 0, HALL.back - 0.1, 1, HALL.ceiling, HALL.back + 0.3);

interface Around {
  /** 0 or 1, the same one as `Platform.call` shows. */
  crowd: number;
  shut?: boolean;
  hall?: boolean;
}

export function tubeGround(
  { carriage, aside, long }: TrainPlan,
  { crowd, shut = false, hall = true }: Around
): Footing {
  const { solids, seats = [], gates = [] } = carriage.room;
  const beside = (boxes: readonly THREE.Box3[]) =>
    boxes.map((box) => box.clone().translate(new THREE.Vector3(aside, 0, 0)));
  const doors = gates.filter(({ min, max }) => shut || min.x + max.x < 0);
  const around = shut
    ? []
    : [
        ...[...(hall ? HALL_BOXES : [STREET_DOORS]), ...SHAFT_SOLIDS].map(turned),
        ...platformSolids(crowd),
        ...[1, -1].map((end) =>
          block(-2, -0.5, end * (long / 2 + 0.1), PLATFORM.edge, 2.5, end * (PLATFORM.half + 0.5))
        ),
      ];
  const boxes = createRoomFooting([...beside(solids), ...beside(doors), ...around], beside(seats));
  if (shut) return boxes;
  return {
    ...boxes,
    floorAt(x, z, feet, drop = STEP_DOWN) {
      const level = boxes.floorAt(x, z, feet, drop);
      const ramp = rampAt(x, z);
      if (ramp === null || ramp > feet + ONTO_THE_RAMP || ramp < feet - drop) return level;
      return level === null ? ramp : Math.max(level, ramp);
    },
  };
}

export function heightAt(x: number): number {
  const along = x - WELL.x;
  return WELL.y + shaftFloor(Math.min(0, Math.max(SHAFT.foot, along)));
}

function rampAt(x: number, z: number): number | null {
  const along = x - WELL.x;
  if (along > COMBS.top[1] || along < COMBS.foot[0] || Math.abs(z) > SHAFT.half) return null;
  return WELL.y + shaftFloor(along);
}

export const WAY_IN: readonly Spot[] = [
  [alongTheHouse(-1.4), 0],
  [ARCH - 0.3, 0],
  [alongTheHouse(-4.15), -0.45],
  [alongTheHouse(COMBS.top[0] - 0.2), -LANES.down],
  [alongTheHouse(COMBS.foot[1] - 0.1), -LANES.down],
  [PLATFORM.lobby - 0.1, -0.25],
  [2.6, 0],
  [AISLE, 0],
];

export function wayOut(door: number): readonly Spot[] {
  return [
    [AISLE, door],
    [LANE, door],
    ...(Math.abs(door) > 1 ? [[LANE, Math.sign(door) * 0.7] as const] : []),
    [PLATFORM.lobby - 0.1, 0.25],
    [alongTheHouse(COMBS.foot[1] - 0.1), -LANES.up],
    [alongTheHouse(COMBS.top[0] - 0.2), -LANES.up],
    [alongTheHouse(-4.15), 0.45],
    [ARCH - 0.3, 0],
    [alongTheHouse(-1.4), 0],
  ];
}

export function doorNearest({ doors }: TrainPlan, z: number): number {
  const middles = doors.map(([from, to]) => (from + to) / 2);
  return middles.reduce((best, door) => (Math.abs(door - z) < Math.abs(best - z) ? door : best), middles[0] ?? 0);
}

/** Whoever is led there walks through solids, so the way itself must not cross the rail between the escalators. */
export function besideTheRail([x, z]: Spot, to: Spot): Spot {
  if (Math.max(x, to[0]) < RAIL.foot || Math.min(x, to[0]) > RAIL.top) return to;
  const between = x > RAIL.foot && x < RAIL.top;
  const lane = Math.sign((between && z) || to[1] || 1) * LANES.down;
  // Any nearer, and a belt that runs the other way would hold them where they are.
  if (between) return [x + Math.sign(to[0] - x) * 0.9, lane];
  return Math.abs(z - lane) < 0.3 ? to : [x < RAIL.foot ? RAIL.foot - 0.1 : RAIL.top + 0.1, lane];
}

export function onwardsFrom(at: Spot, way: readonly Spot[], ahead = 0.9): Spot | null {
  const [x, z] = at;
  const onPlatform = x > PLATFORM.edge && x < PLATFORM.wall && Math.abs(z) > 1.4;
  if (onPlatform) return Math.abs(x - LANE) > 0.3 ? [LANE, z] : [LANE, 0];
  const last = way[way.length - 1];
  if (Math.hypot(last[0] - x, last[1] - z) < 0.12) return null;
  let [nearest, leg, share] = [Number.POSITIVE_INFINITY, 0, 0];
  for (let i = 1; i < way.length; i++) {
    const [[ax, az], [bx, bz]] = [way[i - 1], way[i]];
    const [dx, dz] = [bx - ax, bz - az];
    const t = THREE.MathUtils.clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1);
    const far = Math.hypot(ax + dx * t - x, az + dz * t - z);
    if (far >= nearest - 1e-6) continue;
    [nearest, leg, share] = [far, i, t];
  }
  let left = Math.max(0.15, ahead - nearest);
  for (let i = leg; i < way.length; i++) {
    const [[ax, az], [bx, bz]] = [way[i - 1], way[i]];
    const long = Math.hypot(bx - ax, bz - az);
    const from = i === leg ? share : 0;
    if (long * (1 - from) >= left) {
      const t = from + left / long;
      return [ax + (bx - ax) * t, az + (bz - az) * t];
    }
    left -= long * (1 - from);
  }
  return last;
}
