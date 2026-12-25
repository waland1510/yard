import { stepLength } from './figure-gait';
import { smooth } from './figure-sculpt';
import { type Moment, Outing, SIGNAL } from './street-walks';

const TICK = 0.1;
const PACE = 0.1;
const FADE = 5;

/**
 * Several who keep their distance along one path. Following an outing by time instead would pile them
 * all up on one spot whenever the first of them waits at a kerb.
 */
export class Procession {
  readonly period: number;
  private readonly walked: Float32Array;
  private readonly path: Float32Array;
  private readonly length: number;
  private readonly fades: boolean;
  private readonly shift: number;
  private readonly step: number;

  constructor(
    outing: Outing,
    readonly speed: number,
    readonly tail: number
  ) {
    const end = outing.now;
    this.period = Math.ceil((end + tail / speed + 1) / SIGNAL) * SIGNAL;
    this.fades = outing.fades;
    this.shift = outing.shift;
    this.step = stepLength(speed);
    outing.shift = 0;
    const m: Moment = { ...EMPTY };
    const steps = Math.ceil(this.period / TICK) + 1;
    this.walked = new Float32Array(steps);
    const spots: number[] = [];
    let last = 0;
    for (let i = 0; i < steps; i++) {
      const t = i * TICK;
      if (t <= end) last = outing.at(t, m).gone;
      else last += speed * TICK;
      this.walked[i] = last;
      while (t <= end && spots.length / 2 <= last / PACE) spots.push(m.x, m.z);
    }
    this.path = Float32Array.from(spots);
    this.length = (spots.length / 2 - 1) * PACE;
    outing.shift = this.shift;
  }

  private gone(time: number) {
    const at = Math.min(this.walked.length - 1.001, Math.max(0, time / TICK));
    const i = Math.floor(at);
    return this.walked[i] + (this.walked[i + 1] - this.walked[i]) * (at - i);
  }

  private spot(gone: number, axis: 0 | 1) {
    const at = Math.min(this.length - 0.001, Math.max(0, gone)) / PACE;
    const i = Math.floor(at);
    const a = this.path[i * 2 + axis];
    return a + (this.path[i * 2 + 2 + axis] - a) * (at - i);
  }

  clock(t: number) {
    return (((t + this.shift) % this.period) + this.period) % this.period;
  }

  /** Metres walked by the first of them. */
  lead(t: number) {
    return this.gone(this.clock(t));
  }

  at(t: number, behind: number, out: Moment): Moment {
    const time = this.clock(t);
    const gone = this.gone(time) - behind;
    out.x = this.spot(gone, 0);
    out.z = this.spot(gone, 1);
    const [ax, az] = [this.spot(gone - 0.3, 0), this.spot(gone - 0.3, 1)];
    const [bx, bz] = [this.spot(gone + 0.3, 0), this.spot(gone + 0.3, 1)];
    out.yaw = Math.atan2(bx - ax, bz - az);
    out.pace = (this.gone(time + 0.15) - this.gone(time - 0.15)) / 0.3;
    out.gone = Math.max(0, gone);
    out.step = this.step;
    out.strides = out.gone / (this.step * 2);
    out.still = 1 - smooth(0.1, 0.8, out.pace);
    out.act = 'wait';
    out.size = gone > 0 && gone < this.length ? 1 : 0;
    if (this.fades) out.size *= smooth(0, FADE, Math.min(gone, this.length - gone));
    return out;
  }

  /** Where one of them will be, for others to walk round. */
  ghost(behind: number): Outing {
    const m: Moment = { ...EMPTY };
    this.at(-this.shift, behind, m);
    const ghost = new Outing([m.x, m.z], 0);
    for (let t = 0.5; t < this.period; t += 0.5) {
      const before = ghost.place;
      this.at(t - this.shift, behind, m);
      const length = Math.hypot(m.x - before[0], m.z - before[1]);
      if (length < 0.02) ghost.stand(0.5, m.yaw, 'wait');
      else ghost.go([m.x, m.z], length / 0.5);
    }
    ghost.period = this.period;
    ghost.shift = this.shift;
    return ghost;
  }
}

const EMPTY: Moment = {
  x: 0,
  z: 0,
  yaw: 0,
  pace: 0,
  gone: 0,
  strides: 0,
  step: 0.6,
  still: 0,
  act: 'wait',
  size: 0,
};
