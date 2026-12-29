import { Outing, type Spot } from './street-walks';

export interface Rounds {
  count: number;
  reach: number;
  speeds: readonly [number, number, number];
  path: (x: number, lane: number) => number;
  stray: number;
  room: number;
  rng: () => number;
}

const APART = 0.92;
const FIRST = 0.9;
/** `least` must be enough to walk from the lanes to the last of the `PLACES` and back. */
const LINGER = { least: 10, most: 15 } as const;
const PLACES = 4;
const MOMENT = 0.5;
const PACE = 1.15;
const STEP = 0.5;
const BEND = 0.04;

const far = (a: Spot, b: Spot) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const lengthOf = (way: readonly Spot[]) => way.slice(1).reduce((sum, spot, i) => sum + far(way[i], spot), 0);
const headingOf = (a: Spot, b: Spot) => Math.atan2(b[0] - a[0], b[1] - a[1]);
const turned = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

function laneAlong({ path, reach }: Rounds, lane: number): readonly Spot[] {
  const steps = Math.ceil((reach * 2) / STEP);
  const all = Array.from({ length: steps + 1 }, (_, i): Spot => {
    const x = (i / steps) * reach * 2 - reach;
    return [x, -path(x, lane)];
  });
  const way = [all[0]];
  let heading = headingOf(all[0], all[1]);
  for (let i = 1; i < steps; i++) {
    const next = headingOf(all[i], all[i + 1]);
    if (turned(next, heading) < BEND) continue;
    way.push(all[i]);
    heading = next;
  }
  return [...way, all[steps]];
}

interface Place {
  spot: Spot;
  yaw: number;
  outer: readonly Spot[];
  middle: readonly Spot[];
}

function placesAt({ room, stray }: Rounds, ends: readonly (readonly [before: Spot, last: Spot])[]) {
  const heading = headingOf(...ends[0]);
  const [ox, oz] = [Math.sin(heading), Math.cos(heading)];
  const [mx, mz] = ends[1][1];
  const middle: Spot = [mx, mz - stray / 2];
  const beside = ([x, z]: Spot) => (x - middle[0]) * oz - (z - middle[1]) * ox;
  const beyond = ([x, z]: Spot) => (x - middle[0]) * ox + (z - middle[1]) * oz;
  const at = (across: number, along: number): Spot => [
    middle[0] + across * oz + along * ox,
    middle[1] - across * ox + along * oz,
  ];
  const start = Math.max(...ends.map(([, last]) => beyond(last))) + FIRST;
  return (lane: number, nth: number, glance: number): Place => {
    const across = beside(ends[lane][1]);
    const side = Math.sign(across);
    const behind = side * Math.max(room, Math.abs(across));
    const along = start + nth * APART;
    return {
      spot: at(behind / 2, along),
      yaw: heading + side * (glance - Math.PI / 2),
      outer: [at(behind, start - 0.5), ...(nth > 0 ? [at(behind, along - 0.35)] : [])],
      middle: [at(0, along - 0.5)],
    };
  };
}

const inTurn = (places: number) => {
  const all = Array.from({ length: places }, (_, i) => i);
  return [...all.filter((i) => i % 2 === 0), ...all.filter((i) => i % 2)];
};

function shareOut(people: number, gap: number): readonly number[] {
  let places = Math.max(1, gap);
  while (people % places > Math.floor(people / places)) places++;
  const longer = people % places;
  return Array.from({ length: Math.floor(people / places) }, (_, i) => inTurn(places + (i < longer ? 1 : 0))).flat();
}

/** All outings must take equally long: then those who do not meet at first never will. */
export function crowdRounds(options: Rounds): Outing[] {
  const { count, speeds, stray, rng } = options;
  const people = count + (count % 2);
  const lanes = [0, 1, 2].map((lane) => laneAlong(options, lane));
  const longest = Math.max(lengthOf(lanes[0]) / speeds[0], lengthOf(lanes[2]) / speeds[2]);
  const walking = lengthOf(lanes[1]) / speeds[1] + longest;
  const standing = 2 * (PLACES - MOMENT);
  const walkers = people - 2 * standing;
  const linger =
    walkers > 0 ? Math.min(LINGER.most, Math.max(LINGER.least, (standing * walking) / walkers)) : LINGER.most;
  const gap = (walking + linger * 2) / people;
  const left = placesAt(
    options,
    lanes.map((way) => [way[1], way[0]])
  );
  const right = placesAt(
    options,
    lanes.map((way) => [way[way.length - 2], way[way.length - 1]])
  );
  const places = shareOut(people / 2, Math.ceil((linger + MOMENT) / (gap * 2)));

  return Array.from({ length: people }, (_, i) => {
    const outer = i % 2 ? 2 : 0;
    const nth = i >> 1;
    const drift = (rng() * stray) / 2;
    const [there, back] = [lanes[outer], lanes[1]].map((way) =>
      way.map(([x, z]): Spot => [x, way === lanes[2] ? z + drift : z - drift])
    );
    back.reverse();
    const home = left(outer, places[nth], rng() * 1.1 - 0.3);
    const away = right(outer, places[nth], rng() * 1.1 - 0.3);
    const toAway = [there[there.length - 1], ...away.outer, away.spot];
    const fromAway = [away.spot, ...away.middle, back[0]];
    const toHome = [back[back.length - 1], ...home.middle, home.spot];
    const fromHome = [home.spot, ...[...home.outer].reverse(), there[0]];
    const atHome = linger - (lengthOf(toHome) + lengthOf(fromHome)) / PACE;
    const atAway = linger - (lengthOf(toAway) + lengthOf(fromAway)) / PACE;

    const outing = new Outing(home.spot, 0).stand(atHome / 2, home.yaw, 'wait');
    const go = (way: readonly Spot[], speed: number) => {
      for (const spot of way) outing.go(spot, speed);
    };
    go(fromHome, PACE);
    go(there, lengthOf(there) / longest);
    go(toAway, PACE);
    outing.stand(atAway, away.yaw, 'wait');
    go(fromAway, PACE);
    go(back, speeds[1]);
    go(toHome, PACE);
    outing.stand(atHome / 2, home.yaw, 'wait');
    outing.period = outing.now;
    outing.shift = i * gap + (rng() - 0.5) * Math.max(0, gap - 1) * 0.4;
    return outing;
  });
}
