import type { Vec } from './figure-maths';
import { smooth } from './figure-sculpt';

export interface Airborne {
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number;
  rise: number;
  /** Positive leans to the right. */
  bank: number;
  /** 1 on its feet, 0 on the wing. */
  perch: number;
  flare: number;
}

export const newAirborne = (): Airborne => ({
  x: 0,
  y: 0,
  z: 0,
  yaw: 0,
  speed: 0,
  rise: 0,
  bank: 0,
  perch: 0,
  flare: 0,
});

interface Knot {
  t: number;
  at: Vec;
  v: [number, number, number];
  rest: number | null;
}

const LOOK = 0.3;
const TURN = Math.PI * 2;

const between = (a: number, b: number, k: number) => {
  const gap = (((b - a + Math.PI) % TURN) + TURN) % TURN;
  return a + (gap - Math.PI) * k;
};

export class Flight {
  private readonly knots: Knot[] = [];
  private readonly glimpse = [0, 0, 0, 0, 0, 0];

  constructor(start: Vec, from: number, rest: number | null = null) {
    this.knots.push({ t: from, at: start, v: [0, 0, 0], rest });
  }

  get now() {
    return this.knots[this.knots.length - 1].t;
  }

  get place(): Vec {
    return this.knots[this.knots.length - 1].at;
  }

  get start() {
    return this.knots[0].t;
  }

  to(at: Vec, speed: number, rest: number | null = null) {
    const [x, y, z] = this.place;
    this.knots.push({
      t: this.now + Math.hypot(at[0] - x, at[1] - y, at[2] - z) / speed,
      at,
      v: [0, 0, 0],
      rest,
    });
    this.settle();
    return this;
  }

  until(time: number) {
    const { rest } = this.knots[this.knots.length - 1];
    this.knots.push({ t: Math.max(time, this.now + 0.1), at: this.place, v: [0, 0, 0], rest });
    return this;
  }

  private settle() {
    for (let i = 0; i < this.knots.length; i++) {
      const [before, here, after] = [
        this.knots[i - 1] ?? this.knots[i],
        this.knots[i],
        this.knots[i + 1] ?? this.knots[i],
      ];
      const span = after.t - before.t;
      for (const k of [0, 1, 2]) here.v[k] = here.rest === null && span > 0 ? (after.at[k] - before.at[k]) / span : 0;
    }
  }

  private index(t: number) {
    const { knots } = this;
    let i = 0;
    while (i < knots.length - 2 && t >= knots[i + 1].t) i++;
    return i;
  }

  private look(time: number) {
    const { knots, glimpse } = this;
    const t = Math.min(knots[knots.length - 1].t, Math.max(knots[0].t, time));
    const i = this.index(t);
    const a = knots[i];
    const b = knots[i + 1];
    const span = b.t - a.t;
    const u = (t - a.t) / span;
    for (let k = 0; k < 3; k++) {
      const gap = b.at[k] - a.at[k];
      const from = a.v[k] * span;
      const to = b.v[k] * span;
      const c2 = 3 * gap - 2 * from - to;
      const c3 = from + to - 2 * gap;
      glimpse[k] = a.at[k] + u * (from + u * (c2 + u * c3));
      glimpse[k + 3] = (from + u * (2 * c2 + u * 3 * c3)) / span;
    }
  }

  at(t: number, out: Airborne): Airborne {
    const { knots, glimpse } = this;
    this.look(t - LOOK);
    const before = Math.atan2(glimpse[3], glimpse[5]);
    this.look(t + LOOK);
    const after = Math.atan2(glimpse[3], glimpse[5]);
    this.look(t);
    out.x = glimpse[0];
    out.y = glimpse[1];
    out.z = glimpse[2];
    const level = Math.hypot(glimpse[3], glimpse[5]);
    out.speed = Math.hypot(level, glimpse[4]);
    out.rise = glimpse[4];
    const turning = (between(0, after - before, 1) / (LOOK * 2)) * smooth(0.5, 2.5, level);
    out.bank = -Math.atan((turning * level) / 12);

    const i = this.index(t);
    const a = knots[i];
    const b = knots[i + 1];
    const leaving = a.rest === null ? 0 : 1 - smooth(a.t, a.t + 0.4, t);
    const landing = b.rest === null ? 0 : smooth(b.t - 0.45, b.t, t);
    const resting = a.rest !== null && b.rest !== null;
    out.perch = resting ? 1 : Math.max(leaving, landing);
    out.flare = resting || b.rest === null ? 0 : smooth(b.t - 1.3, b.t - 0.5, t) * (1 - landing);
    const rest = resting || leaving > landing ? a.rest : b.rest;
    out.yaw = level > 0.05 ? Math.atan2(glimpse[3], glimpse[5]) : (rest ?? 0);
    if (rest !== null && out.perch > 0) out.yaw = between(out.yaw, rest, resting ? 1 : smooth(0, 0.9, out.perch));
    return out;
  }
}
