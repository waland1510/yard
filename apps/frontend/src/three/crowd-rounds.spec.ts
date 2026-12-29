import { crowdRounds, type Rounds } from './crowd-rounds';
import { makeRng } from './rng';
import { newMoment } from './street-walks';

const along = (options: Partial<Rounds> = {}): Rounds => ({
  count: 30,
  reach: 16,
  speeds: [1.28, 1.26, 1.24],
  path: (x, lane) => 8 + lane * 0.85 + Math.hypot(x, 5),
  stray: 0.2,
  room: 1,
  rng: makeRng(3),
  ...options,
});

function* watch(options: Partial<Rounds>, seconds = 240, step = 0.2) {
  const rounds = crowdRounds(along(options));
  for (let t = 0; t < seconds; t += step)
    yield rounds.map((round) => {
      const moment = newMoment();
      round.at(t, moment);
      return moment;
    });
}

it('crowdRounds_everybody_takesEquallyLong_soNobodyIsCaughtUpWith', () => {
  const rounds = crowdRounds(along());
  expect(rounds).toHaveLength(30);
  expect(
    Math.max(...rounds.map(({ period }) => period)) - Math.min(...rounds.map(({ period }) => period))
  ).toBeLessThan(1e-6);
});

it('crowdRounds_nobody_shrinksOrLeaps', () => {
  let before: { x: number; z: number }[] = [];
  let leap = 0;
  for (const now of watch({})) {
    expect(now.every(({ size }) => size === 1)).toBe(true);
    now.forEach(({ x, z }, i) => {
      if (before[i]) leap = Math.max(leap, Math.hypot(x - before[i].x, z - before[i].z));
    });
    before = now.map(({ x, z }) => ({ x, z }));
  }
  expect(leap).toBeLessThan(0.35);
});

it.each([10, 30, 60])('crowdRounds_%i_people_passWithoutTouching', (count) => {
  let closest = Number.POSITIVE_INFINITY;
  for (const now of watch({ count })) {
    now.forEach(({ x, z }, i) => {
      for (const other of now.slice(i + 1)) closest = Math.min(closest, Math.hypot(x - other.x, z - other.z));
    });
  }
  expect(closest).toBeGreaterThan(0.38);
});

it('crowdRounds_nobody_straysFromTheLastLaneTowardsTheHouses', () => {
  const { path, reach } = along();
  let beyond = Number.NEGATIVE_INFINITY;
  for (const now of watch({ stray: 0.4 }))
    for (const { x, z } of now) if (Math.abs(x) < reach - 0.5) beyond = Math.max(beyond, -z - path(x, 2));
  expect(beyond).toBeLessThan(0.1);
});

it('crowdRounds_someAlwaysStandAbout_atBothEnds', () => {
  for (const now of watch({}, 120, 5)) {
    const standing = now.filter(({ still }) => still > 0.9);
    expect(standing.some(({ x }) => x < -16)).toBe(true);
    expect(standing.some(({ x }) => x > 16)).toBe(true);
  }
});
