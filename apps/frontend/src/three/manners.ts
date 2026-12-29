import { mix, smooth } from './figure-sculpt';
import type { Moment } from './street-walks';
import type { Stranger, Throng } from './throng';

const SHOULDER = 0.24;
const ELBOW = 0.48;
const STANDS = 0.25;
const SLACK = 0.15;
const SECOND_THOUGHTS = 0.7;
const HOME = 0.6;
const EAGER = 3;
const EASE = 6;
const LAPSE = 1;
const NOTICES = 4.6;
const NECK = 1;
const QUIET = 8;
const RIDER = { front: 1.4, back: 0.9, bars: 0.55, notice: 2, slowest: 0.6 };
const AWAY = 1;
const HURRY = 2.8;
const SOONEST = 0.3;

const WAYS = {
  feet: { notice: 1.7, pace: 1.1 },
  skates: { notice: 1.3, pace: 2.2 },
  bicycle: { notice: 1.6, pace: 2.4 },
} as const;

const clamp = (x: number, most: number) => Math.min(most, Math.max(-most, x));
const within = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));

export class Manners {
  private wide = SHOULDER;
  private front = 0;
  private back = 0;
  private now = Number.NaN;
  private side: 1 | -1 | 0 = 0;
  private x = 0;
  private z = 0;
  private vx = 0;
  private vz = 0;
  private veer = 0;
  private regard = 0;
  private glance = 0;
  private rang = Number.NEGATIVE_INFINITY;

  constructor(
    private readonly throng: Throng,
    private readonly by: keyof typeof WAYS = 'feet'
  ) {}

  include(beside: number, ahead: number) {
    this.wide = Math.max(this.wide, Math.abs(beside) + SHOULDER);
    this.front = Math.max(this.front, ahead);
    this.back = Math.max(this.back, -ahead);
  }

  mind(m: Moment, t: number) {
    if (t !== this.now) this.think(m, t);
    this.shift(m);
    m.yaw += this.veer;
    m.regard = this.regard;
    m.glance = clamp(this.glance - this.veer, NECK);
  }

  shift(m: Moment) {
    m.x += this.x;
    m.z += this.z;
  }

  private forget() {
    this.side = 0;
    this.x = 0;
    this.z = 0;
    this.vx = 0;
    this.vz = 0;
    this.veer = 0;
    this.regard = 0;
  }

  private think(m: Moment, t: number) {
    const gone = t - this.now;
    this.now = t;
    if (!(gone >= 0 && gone < LAPSE) || m.size < 0.5) {
      this.forget();
      return;
    }
    const dt = Math.min(0.1, gone);
    const { stranger } = this.throng;
    const { notice, pace } = WAYS[this.by];
    const [sin, cos] = [Math.sin(m.yaw), Math.cos(m.yaw)];
    const off = this.x * cos - this.z * sin;
    const along = this.x * sin + this.z * cos;

    let goal = 0;
    let most = HOME;
    let regard = 0;
    if (stranger) {
      const [dx, dz] = [stranger.x - m.x, stranger.z - m.z];
      const [ahead, aside] = [dx * sin + dz * cos, dx * cos - dz * sin];
      const closing = Math.max(0, m.pace - stranger.vx * sin - stranger.vz * cos);
      const berth = ELBOW + this.wide;
      const near = ahead > -this.back - berth && ahead < this.front + berth + closing * notice;
      if (m.pace > STANDS && near && Math.abs(aside) < berth + (this.side ? SLACK : 0)) {
        const spot = (side: number) => aside + side * berth;
        this.side ||= this.choose(spot, stranger.x + cos * berth, stranger.z - sin * berth, [2 * cos, 2 * sin], berth);
        const other = Math.abs(spot(-this.side));
        if (ahead > berth && Math.abs(spot(this.side)) > other + SECOND_THOUGHTS) this.side = this.side > 0 ? -1 : 1;
        goal = this.side > 0 ? Math.max(0, spot(1)) : Math.min(0, spot(-1));
        most = pace;
        this.warn(t, ahead, closing);
      } else this.side = 0;
      const far = Math.hypot(ahead - along, aside - off);
      regard = (1 - smooth(1.6, NOTICES, far)) * smooth(-0.35, 0.15, far > 0.01 ? (ahead - along) / far : 1);
      const face = clamp(Math.atan2(aside - off, ahead - along), NECK);
      this.glance = this.regard < 0.02 ? face : mix(this.glance, face, 1 - Math.exp(-8 * dt));
    }
    if (m.pace <= STANDS) goal = off;

    const aside = stranger?.rides ? this.leaveTheWay(m, stranger) : null;
    const ease = 1 - Math.exp(-EASE * (aside ? 2 : 1) * dt);
    const [out, on] = [clamp((goal - off) * EAGER, most), m.pace > STANDS ? clamp(-along * EAGER, HOME) : 0];
    const [wishX, wishZ] = aside ?? [cos * out + sin * on, cos * on - sin * out];
    this.vx += (wishX - this.vx) * ease;
    this.vz += (wishZ - this.vz) * ease;
    this.x += this.vx * dt;
    this.z += this.vz * dt;
    this.regard += (regard - this.regard) * (1 - Math.exp(-5 * dt));
    const way = Math.atan2(sin * m.pace + this.vx, cos * m.pace + this.vz);
    this.veer = within(way - m.yaw) * 0.8 * smooth(STANDS, 0.8, m.pace);
  }

  private leaveTheWay(m: Moment, { x, z, vx, vz }: Stranger): readonly [number, number] | null {
    const speed = Math.hypot(vx, vz);
    if (speed < RIDER.slowest) return null;
    const [ux, uz] = [vx / speed, vz / speed];
    const [px, pz] = [m.x + this.x - x, m.z + this.z - z];
    const ahead = px * ux + pz * uz;
    if (ahead < -RIDER.back || ahead > RIDER.front + speed * RIDER.notice) return null;
    const left = Math.max(SOONEST, (ahead - RIDER.front) / speed);
    const own = m.pace * (Math.sin(m.yaw) * uz - Math.cos(m.yaw) * ux);
    const miss = px * uz - pz * ux + own * left;
    const clear = RIDER.bars + this.wide;
    if (Math.abs(miss) > clear + AWAY) return null;
    if (Math.abs(miss) > clear) return [0, 0];
    const cost = (side: number) =>
      Math.abs(side * clear - miss) +
      this.throng.trouble(x + ux * ahead + uz * side * clear, z + uz * ahead - ux * side * clear, false);
    const side = cost(1) < cost(-1) ? 1 : -1;
    const push = Math.min(HURRY, Math.abs(side * clear - miss) / (left * 0.7)) * side;
    return [uz * push, -ux * push];
  }

  private choose(
    spot: (side: number) => number,
    x: number,
    z: number,
    [across, down]: readonly [number, number],
    berth: number
  ): 1 | -1 {
    const { throng, by } = this;
    const wheels = by !== 'feet';
    const left = Math.abs(spot(1)) + throng.trouble(x, z, wheels);
    const right = Math.abs(spot(-1)) + throng.trouble(x - across * berth, z + down * berth, wheels);
    return left < right ? 1 : -1;
  }

  private warn(t: number, ahead: number, closing: number) {
    if (this.by !== 'bicycle' || ahead < 1 || closing < 1 || t - this.rang < QUIET) return;
    this.rang = t;
    this.throng.rings++;
  }
}
