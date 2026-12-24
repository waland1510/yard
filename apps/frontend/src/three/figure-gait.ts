import { mix, smooth } from './figure-sculpt';

export const RUNNING = 2;

export const stepLength = (speed: number) => (speed > RUNNING ? 0.55 + 0.24 * speed : 0.36 + 0.23 * speed);

export const planted = (running: boolean) => (running ? 0.36 : 0.61);

const ANKLE = 0.08;
const HEEL = 0.06;
const BALL = 0.135;

interface Footfall {
  ahead: number;
  up: number;
  /** Positive lifts the heel, negative the toes. */
  tilt: number;
}

const peeled = (u: number) => smooth(0.5, 1.12, u) / smooth(0.5, 1.12, 1);

const rolled = (tilt: number): readonly [ahead: number, up: number] => {
  const [sin, cos] = [Math.sin(Math.abs(tilt)), Math.cos(tilt)];
  return tilt > 0
    ? [BALL - BALL * cos + ANKLE * sin, ANKLE * cos + BALL * sin]
    : [HEEL * cos - HEEL - ANKLE * sin, ANKLE * cos + HEEL * sin];
};

/** `cycle` is 0..1 from landing and must advance by distance / (2 * step), or planted feet slide. */
export function footfall(cycle: number, step: number, running: boolean): Footfall {
  const down = planted(running);
  const travel = down * step * 2;
  const reach = travel * (running ? 0.42 : 0.365);
  const lift = running ? 0.9 : 0.98;
  const strike = running ? -0.12 : -0.32;
  if (cycle < down) {
    const u = cycle / down;
    const tilt = u < 0.14 ? strike * (1 - u / 0.14) : lift * peeled(u);
    const [ahead, up] = rolled(tilt);
    return { ahead: reach - u * travel + ahead, up, tilt };
  }
  const w = (cycle - down) / (1 - down);
  const off = rolled(lift);
  const on = rolled(strike);
  const [from, to] = [reach - travel + off[0], reach + on[0]];
  const pull = (-travel * (1 - down)) / down;
  const [w2, w3] = [w * w, w * w * w];
  const ahead = (2 * w3 - 3 * w2 + 1) * from + (3 * w2 - 2 * w3) * to + (w3 - w2) * pull;
  const swing = Math.sin(Math.PI * w ** 0.75);
  return {
    ahead,
    up: mix(off[1], on[1], smooth(0, 0.9, w)) + (running ? 0.26 : 0.045) * swing,
    tilt: mix(lift, strike, smooth(0, 0.75, w)),
  };
}
