import { bendOf, mouthOf, roundTheBend, STREET_END, type StreetSite, stationFacing, terraceFrom } from './street-site';

const site = (parts: Partial<StreetSite>): StreetSite => ({
  roads: ['north', 'east', 'south', 'west'],
  rivers: new Set(),
  stations: [],
  scene: new Set(),
  ...parts,
});

it('mouthOf_deadEnds_openOnTheSetTheRiverOrACourt', () => {
  expect(mouthOf(site({}), 'north')).toBe('road');
  expect(mouthOf(site({ roads: ['north', 'south', 'west'] }), 'east')).toBe('court');
  expect(mouthOf(site({ roads: ['north', 'south'], scene: new Set(['NE', 'SE']) }), 'east')).toBe('scene');
  const quay = site({ roads: ['north', 'west'], rivers: new Set(['east']) });
  expect(mouthOf(quay, 'east')).toBe('river');
  expect(mouthOf(quay, 'south')).toBe('river');
});

it('terraceFrom_besideASet_resumesWhereTheStagingSays', () => {
  const beside = (terracesFrom?: number | null) =>
    terraceFrom(site({ scene: new Set(['NW']), terracesFrom }), 'north', 1);
  expect(beside(38)).toBe(38);
  expect(beside(null)).toBeNull();
  expect(beside()).toBeGreaterThan(20);
});

it('terraceFrom_secondStationInARow_startsBehindIt', () => {
  const near = { x: 7.8, z: 11.2 };
  const far = { x: 7.8, z: 18.6 };
  const one = terraceFrom(site({ stations: [near] }), 'south', 1) ?? 0;
  const two = terraceFrom(site({ stations: [near, far] }), 'south', 1) ?? 0;
  expect(one).toBeGreaterThan(14.4);
  expect(two).toBeGreaterThan(21.8);
  expect(stationFacing(site({ stations: [near] }), 'south', 1)).toBe(true);
  expect(stationFacing(site({ stations: [near] }), 'east', -1)).toBe(false);
});

it('bendOf_besideWaterOrAnOpenSide_turnsAwayFromIt', () => {
  const quay = site({ roads: ['north', 'west', 'south'], rivers: new Set(['east']) });
  const open = site({ scene: new Set(['NW', 'SW']), terracesFrom: null });
  for (const nodeId of [1, 2]) {
    expect(bendOf(quay, nodeId, 'north')).toBe(1);
    expect(bendOf(quay, nodeId, 'south')).toBe(-1);
    expect(bendOf(open, nodeId, 'north')).toBe(-1);
    expect(Math.abs(bendOf(site({}), nodeId, 'north'))).toBe(1);
  }
});

it('roundTheBend_atTheFarEnd_carriesOnFromTheStraight', () => {
  expect(roundTheBend(1, 0)).toEqual({ x: 0, z: STREET_END, yaw: 0 });
  expect(roundTheBend(-1, 30).x).toBeLessThan(-3);
});
