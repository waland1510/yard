import type { Direction } from './directions';
import { stepLength } from './figure-gait';
import type { StopKind } from './london-stops';
import { pickFloat } from './rng';
import {
  ALL_DIRS,
  armSideQuadrant,
  type Quadrant,
  quadrantDirs,
  quadrantSign,
  ROAD_HALF,
  rotYForDirection,
} from './street-plan';

export type Spot = readonly [number, number];
type Rng = () => number;

/** Seconds from one green man to the next. Every outing lasts a whole number of these. */
export const SIGNAL = 30;
const GREEN = 5;
/** When the junction belongs to bicycles: the last walker is across by then. */
export const RIDING = { from: 17, to: 27 } as const;
const EASE = 0.3;
const ELBOW_ROOM = 0.9 ** 2;

const RING: readonly Quadrant[] = ['NE', 'SE', 'SW', 'NW'];
const ARM_AFTER: readonly Direction[] = ['east', 'south', 'west', 'north'];
const OPPOSITE: Record<Direction, Direction> = { north: 'south', south: 'north', east: 'west', west: 'east' };

export interface StreetPlan {
  roads: readonly Direction[];
  rivers: ReadonlySet<Direction>;
  stations: ReadonlySet<Quadrant>;
  stops: Partial<Record<Direction, StopKind>>;
  sideStreets: boolean;
}

export type Act = 'wait' | 'chat' | 'queue' | 'puffed' | 'sit';

export interface Moment {
  x: number;
  z: number;
  yaw: number;
  pace: number;
  gone: number;
  /** A stride is two steps; `step` is the length of one. */
  strides: number;
  step: number;
  still: number;
  act: Act;
  size: number;
  glance: number;
  regard: number;
}

export const newMoment = (): Moment => ({
  x: 0,
  z: 0,
  yaw: 0,
  pace: 0,
  gone: 0,
  strides: 0,
  step: stepLength(1.2),
  still: 0,
  act: 'wait',
  size: 0,
  glance: 0,
  regard: 0,
});

interface Leg {
  from: number;
  to: number;
  a: Spot;
  b: Spot;
  gone: number;
  strides: number;
  step: number;
  length: number;
  yaw: number;
  act: Act | null;
}

const smooth = (x: number) => {
  const k = Math.min(1, Math.max(0, x));
  return k * k * (3 - 2 * k);
};

export class Outing {
  private readonly legs: Leg[] = [];
  private spot: Spot;
  private walked = 0;
  private strides = 0;
  private step = stepLength(1.2);
  private readonly start: number;
  period: number = SIGNAL;
  now: number;
  fades = false;
  shift = 0;

  constructor(from: Spot, start: number) {
    this.spot = from;
    this.start = start;
    this.now = start;
  }

  get place(): Spot {
    return this.spot;
  }

  go(to: Spot, speed: number) {
    const length = Math.hypot(to[0] - this.spot[0], to[1] - this.spot[1]);
    if (length < 0.01) return this;
    const until = this.now + length / speed;
    const yaw = Math.atan2(to[0] - this.spot[0], to[1] - this.spot[1]);
    this.step = stepLength(speed);
    this.legs.push({ ...this.leg(until, to, yaw), length });
    this.walked += length;
    this.strides += length / (this.step * 2);
    this.spot = to;
    this.now = until;
    return this;
  }

  stand(seconds: number, yaw: number, act: Act) {
    const until = this.now + seconds;
    this.legs.push({ ...this.leg(until, this.spot, yaw), act });
    this.now = until;
    return this;
  }

  private leg(to: number, b: Spot, yaw: number): Leg {
    const { now, spot, walked, strides, step } = this;
    return { from: now, to, a: spot, b, gone: walked, strides, step, length: 0, yaw, act: null };
  }

  cross(to: Spot, speed: number, dither: number) {
    const phase = this.now % SIGNAL;
    if (phase > GREEN) {
      const yaw = Math.atan2(to[0] - this.spot[0], to[1] - this.spot[1]);
      this.stand(SIGNAL - phase + dither, yaw, 'wait');
    }
    return this.go(to, speed);
  }

  finish(turns: number) {
    this.period = Math.ceil((this.now + 0.5) / SIGNAL) * SIGNAL;
    this.shift = Math.floor(turns) * SIGNAL;
    return this;
  }

  private sample(time: number) {
    const t = Math.min(this.now, Math.max(this.start, time));
    const leg = this.legs.find(({ to }) => t <= to) ?? this.legs[this.legs.length - 1];
    const k = leg.to > leg.from ? (t - leg.from) / (leg.to - leg.from) : 1;
    return {
      leg,
      x: leg.a[0] + (leg.b[0] - leg.a[0]) * k,
      z: leg.a[1] + (leg.b[1] - leg.a[1]) * k,
      gone: leg.gone + leg.length * k,
      strides: leg.strides + (leg.length * k) / (leg.step * 2),
    };
  }

  private track: Float32Array | null = null;

  private steps() {
    if (this.track) return this.track;
    const track = new Float32Array(this.period * 4).fill(Number.NaN);
    for (let i = 0; i < this.period * 2; i++) {
      const time = this.clock(i / 2);
      if (time < this.start || time > this.now) continue;
      const { x, z } = this.sample(time);
      track[i * 2] = x;
      track[i * 2 + 1] = z;
    }
    this.track = track;
    return track;
  }

  bumps(other: Outing) {
    const [a, b] = [this.steps(), other.steps()];
    let count = 0;
    for (let i = 0; i < 2400; i += 2) {
      const [j, k] = [i % a.length, i % b.length];
      const [dx, dz] = [a[j] - b[k], a[j + 1] - b[k + 1]];
      if (dx * dx + dz * dz < ELBOW_ROOM) count++;
    }
    return count;
  }

  clock(t: number) {
    return (((t + this.shift) % this.period) + this.period) % this.period;
  }

  at(t: number, out: Moment, ahead = 0): Moment {
    const time = this.clock(t) + ahead;
    const [before, here, after] = [time - EASE, time, time + EASE].map((s) => this.sample(s));
    const walked = after.gone - before.gone;
    const { leg } = here;
    out.x = (before.x + after.x) / 2;
    out.z = (before.z + after.z) / 2;
    out.gone = (before.gone + after.gone) / 2;
    out.strides = (before.strides + after.strides) / 2;
    out.step = (before.leg.step + after.leg.step) / 2;
    out.pace = walked / (EASE * 2);
    out.act = leg.act ?? 'wait';
    out.still = leg.act ? smooth((time - leg.from) / 0.7) * smooth((leg.to - time) / 0.7) : 0;
    if (leg.act && this.legs.length === 1) out.still = 1;
    const [dx, dz] = [after.x - before.x, after.z - before.z];
    const facing = out.still * 0.3;
    const x = dx + Math.sin(leg.yaw) * facing;
    const z = dz + Math.cos(leg.yaw) * facing;
    if (Math.hypot(x, z) > 1e-5) out.yaw = Math.atan2(x, z);
    else out.yaw = leg.yaw;
    const inside = time >= this.start && time <= this.now;
    out.size = inside ? 1 : 0;
    if (inside && this.fades) out.size = smooth(Math.min(here.gone, this.walked - here.gone) / 5);
    return out;
  }
}

export function loiter(x: number, z: number, yaw: number, act: Act) {
  const stay = new Outing([x, z], 0).stand(SIGNAL, yaw, act);
  stay.period = SIGNAL;
  return stay;
}

export function armSpot(dir: Direction, lateral: number, along: number): Spot {
  const yaw = rotYForDirection(dir);
  return [lateral * Math.cos(yaw) + along * Math.sin(yaw), along * Math.cos(yaw) - lateral * Math.sin(yaw)];
}

const sideOf = (dir: Direction, q: Quadrant) => (armSideQuadrant(dir, 1) === q ? 1 : -1);

function lane(plan: StreetPlan, dir: Direction, side: 1 | -1, inbound: boolean): number | null {
  const kind = side === 1 ? plan.stops[dir] : undefined;
  const [inner, outer] = plan.sideStreets ? [6.4, 7] : [5.8, 6.35];
  if (kind === 'bus') return inbound ? null : 7.1;
  if (plan.stations.has(armSideQuadrant(dir, side))) return inbound ? null : 6.2;
  if (kind === 'taxi') return inbound ? null : 7;
  return inbound ? inner : outer;
}

const HIDDEN = 15;
const SIDE_LANE = 44.75;
const FAR = 84;

export interface StrollOptions {
  speed: number;
  crossings: number;
  towards?: { dir: Direction; side: 1 | -1 };
  pause?: { along: number; seconds: number; yaw: number; act: Act; after: number };
  greet?: { seconds: number; act: Act };
}

export function stroll(plan: StreetPlan, rng: Rng, options: StrollOptions): Outing | null {
  const { speed, towards, pause, greet } = options;
  for (let attempt = 0; attempt < 24; attempt++) {
    const from = plan.roads[Math.floor(rng() * plan.roads.length)];
    const side = rng() < 0.5 ? 1 : -1;
    const inner = lane(plan, from, side, true);
    if (inner === null) continue;
    const steps = around(plan, rng, from, side, options.crossings, towards);
    if (!steps) continue;
    const { last, lastSide, path } = steps;
    const outer = lane(plan, last, lastSide, false);
    if (outer === null) continue;

    const start = rng() * SIGNAL * 0.9;
    const outing = plan.sideStreets
      ? new Outing(armSpot(from, side * HIDDEN, SIDE_LANE), start).go(armSpot(from, side * inner, SIDE_LANE), speed)
      : new Outing(armSpot(from, side * inner, FAR), start);
    outing.go(armSpot(from, side * inner, 8.4), speed);
    let greeted = false;
    for (const { to, crossing } of path) {
      if (crossing) outing.cross(to, Math.max(speed, 1.2), 0.2 + rng() * 0.9);
      else outing.go(to, speed);
      if (greet && !greeted && !crossing) {
        greeted = true;
        outing.stand(greet.seconds, Math.atan2(-to[0], -to[1]), greet.act);
      }
    }
    outing.go(armSpot(last, lastSide * outer, 8.6), speed);
    if (pause) {
      outing.go(armSpot(last, lastSide * outer, pause.along), speed);
      outing.stand(pause.seconds, rotYForDirection(last) + pause.yaw, pause.act);
    }
    const leaving = pause?.after ?? speed;
    if (plan.sideStreets) {
      outing.go(armSpot(last, lastSide * outer, SIDE_LANE), leaving);
      outing.go(armSpot(last, lastSide * HIDDEN, SIDE_LANE), leaving);
    } else outing.go(armSpot(last, lastSide * outer, FAR), leaving);
    outing.fades = !plan.sideStreets;
    return outing.finish(rng() * 8);
  }
  return null;
}

function around(
  plan: StreetPlan,
  rng: Rng,
  from: Direction,
  side: 1 | -1,
  crossings: number,
  towards: StrollOptions['towards']
) {
  let ring = RING.indexOf(armSideQuadrant(from, side));
  const step = ARM_AFTER[ring] === from ? -1 : 1;
  const path: { to: Spot; crossing: boolean }[] = [];
  const corner = (q: Quadrant): Spot => [quadrantSign(q).sx * 6.4, quadrantSign(q).sz * 6.4];
  let left = crossings;
  let turn = step;
  const cross = (dir: Direction, next: number) => {
    const s = sideOf(dir, RING[ring]);
    const along = (s > 0 ? 5.8 : 6.4) + pickFloat(rng, -0.12, 0.12);
    path.push({ to: armSpot(dir, s * 5.7, along), crossing: false });
    path.push({ to: armSpot(dir, -s * 5.7, along), crossing: true });
    ring = next;
  };
  path.push({ to: corner(RING[ring]), crossing: false });
  if (left > 0 && rng() < 0.4) {
    turn = -step;
    cross(from, (ring + turn + 4) % 4);
    path.push({ to: corner(RING[ring]), crossing: false });
    left--;
  }
  for (let i = 0; i < 4; i++) {
    const dir = ARM_AFTER[turn > 0 ? ring : (ring + 3) % 4];
    const next = (ring + turn + 4) % 4;
    if (plan.rivers.has(dir)) return null;
    const open = plan.roads.includes(dir);
    const here = sideOf(dir, RING[ring]);
    const wanted = towards ? towards.dir === dir && towards.side === here : left <= 0;
    if (open && wanted) return { last: dir, lastSide: here as 1 | -1, path };
    if (open) {
      if (left <= 0) return null;
      left--;
      cross(dir, next);
    } else ring = next;
    path.push({ to: corner(RING[ring]), crossing: false });
  }
  return null;
}

export function ride(plan: StreetPlan, rng: Rng, speed: number): Outing | null {
  const gutter = 4.4;
  const free = (dir: Direction | undefined): dir is Direction =>
    dir !== undefined && plan.roads.includes(dir) && plan.stops[dir] !== 'bus';
  const ways = plan.roads.flatMap((from) => {
    const left = ALL_DIRS.find((dir) => {
      const [x, z] = armSpot(from, -1, 0);
      const [dx, dz] = armSpot(dir, 0, 1);
      return Math.hypot(x - dx, z - dz) < 0.01;
    });
    return [OPPOSITE[from], left].filter(free).map((to) => ({ from, to, straight: to === OPPOSITE[from] }));
  });
  if (ways.length === 0) return null;
  const { from, to, straight } = ways[Math.floor(rng() * ways.length)];
  const approach = plan.sideStreets ? 47 - 8 + 20 - gutter : FAR - 8;
  const start = (((RIDING.from + 1 + rng() * 3 - approach / speed) % SIGNAL) + SIGNAL) % SIGNAL;
  const outing = plan.sideStreets
    ? new Outing(armSpot(from, -20, 47), start).go(armSpot(from, -gutter, 47), speed)
    : new Outing(armSpot(from, -gutter, FAR), start);
  if (!straight) outing.go(armSpot(from, -gutter, gutter), speed);
  if (plan.sideStreets) outing.go(armSpot(to, gutter, 47), speed).go(armSpot(to, 20, 47), speed);
  else outing.go(armSpot(to, gutter, FAR), speed);
  outing.fades = !plan.sideStreets;
  return outing.finish(rng() * 4);
}

export function openCorners(plan: StreetPlan): Quadrant[] {
  return RING.filter((q) => !plan.stations.has(q) && !quadrantDirs(q).some((dir) => plan.rivers.has(dir)));
}

export function footing(plan: StreetPlan, x: number, z: number): number {
  const [across, along] = Math.abs(x) > Math.abs(z) ? [Math.abs(z), Math.abs(x)] : [Math.abs(x), Math.abs(z)];
  const kerb = smooth((across - ROAD_HALF + 0.1) / 0.3);
  if (kerb === 1 || along < ROAD_HALF) return 0.012 + 0.045 * kerb;
  const dir: Direction = Math.abs(x) > Math.abs(z) ? (x > 0 ? 'east' : 'west') : z > 0 ? 'south' : 'north';
  return plan.roads.includes(dir) ? 0.012 + 0.045 * kerb : 0.057;
}
