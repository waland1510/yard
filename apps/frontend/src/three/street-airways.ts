import type { Direction } from './directions';
import type { Vec } from './figure-maths';
import { mix } from './figure-sculpt';
import type { Flight } from './street-flight';
import { rotYForDirection } from './street-plan';
import { armSpot } from './street-walks';

const TURN = Math.PI * 2;
/** Above the lantern ropes and the bridges between the houses, and out in the middle of the road. */
const CORRIDOR: readonly (readonly [along: number, high: number])[] = [
  [88, 13.4],
  [44, 13],
  [25, 12.3],
  [15.5, 10.4],
  [9.4, 8.6],
];

export const over = (dir: Direction, along: number, high: number): Vec => {
  const [x, z] = armSpot(dir, 0, along);
  return [x, high, z];
};

export const round = (angle: number, reach: number, high: number): Vec => [
  Math.sin(angle) * reach,
  high,
  Math.cos(angle) * reach,
];

export const entrance = (dir: Direction) => over(dir, CORRIDOR[0][0], CORRIDOR[0][1]);

export function comeIn(flight: Flight, dir: Direction, fast: number, slow: number) {
  CORRIDOR.slice(1).forEach(([along, high], i) => {
    flight.to(over(dir, along, high), mix(fast, slow, i / (CORRIDOR.length - 2)));
  });
}

export function goOut(flight: Flight, dir: Direction, slow: number, fast: number) {
  [...CORRIDOR].reverse().forEach(([along, high], i) => {
    flight.to(over(dir, along, high), mix(slow, fast, i / (CORRIDOR.length - 1)));
  });
}

export const sweep = (from: number, to: number, way: number) => {
  const gap = (((to - from) * way) % TURN) + TURN;
  return gap % TURN;
};

interface Bend {
  from: number;
  by: number;
  way: number;
  reach: number;
  speed: number;
  high: (k: number) => number;
}

export function bank(flight: Flight, { from, by, way, reach, speed, high }: Bend) {
  const steps = Math.max(1, Math.round(by / 0.6));
  for (let i = 1; i <= steps; i++) flight.to(round(from + way * by * (i / steps), reach, high(i / steps)), speed);
}

export const angleOf = (dir: Direction) => rotYForDirection(dir);
