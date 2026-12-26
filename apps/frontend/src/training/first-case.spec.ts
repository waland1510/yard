import { neighborsOf } from '../core/map-data';
import { ARREST, CHASE, GUARDED, remaining, SIGHTING, SQUAD, TRAIL } from './first-case';

it('firstCase_everyRide_followsARealTaxiRoad', () => {
  for (const { from, to } of [CHASE, ...SQUAD, { from: SIGHTING, to: ARREST }, { from: CHASE.to, to: ARREST }]) {
    expect(neighborsOf(from, 'taxi')).toContain(to);
  }
});

it('firstCase_afterTheSquadChecksTwoStreets_onlyThePalaceIsLeft', () => {
  expect(neighborsOf(SIGHTING, 'taxi')).toContain(GUARDED);
  expect(TRAIL).toHaveLength(3);
  expect(remaining(1)).toHaveLength(2);
  expect(remaining(2)).toEqual([ARREST]);
});
