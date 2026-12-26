import { FULL_GAME, GAME_GRAPH, type Move, QUICK_GAME } from '@yard/shared-utils';
import { deadline, escapeRoutes, pulse, readTrail } from './chase-pressure';
import { manhuntDemoState } from './manhunt-demo';
import { whereabouts } from './whereabouts';

const ride = (position: number): Move => ({ role: 'culprit', position, type: 'taxi' });
const raid = (position: number): Move => ({ role: 'detective1', position, type: 'taxi' });
const sighting = [ride(20), ride(9), ride(1)];
const [fugitive, detective] = manhuntDemoState().players;

it.each([FULL_GAME, QUICK_GAME])('deadline_$length_matchesTheSightingsAndLastChapter', (rules) => {
  expect(deadline(0, rules)).toBeNull();
  expect(deadline(rules.reveals[0] - 1, rules)).toBe('watch');
  expect(deadline(rules.reveals[0], rules)).toBeNull();
  expect(deadline((rules.rounds * 5) / 6, rules)).toBe('final');
  expect(deadline(rules.rounds - 1, rules)).toBe('final');
});

it('readTrail_publicSighting_onlyReportsAnAdjacentArrivalInThatRound', () => {
  expect(readTrail(sighting, [], FULL_GAME)).toBeNull();
  expect(readTrail([...sighting, raid(199)], [], FULL_GAME)).toBeNull();
  expect(readTrail([...sighting, raid(8)], [], FULL_GAME)).toBe('near');
  expect(readTrail([...sighting, raid(8), ride(9)], [], FULL_GAME)).toBe('lock');
});

it('readTrail_everyHiddenPosition_givesDetectivesTheSameClues', () => {
  for (const position of GAME_GRAPH.keys()) {
    const players = [{ ...fugitive, position }];
    const trail = [...sighting, ride(position)];
    expect(readTrail(trail, players, FULL_GAME)).toBe('closing');
    expect(readTrail([...trail, raid(8)], players, FULL_GAME)).toBe('lock');
  }
});

it('readTrail_concealedTicket_doesNotGiveAwayEvenAFerry', () => {
  const ticket = { ...ride(9), secret: true };
  const hidden = [...sighting, ticket];
  const ferry: Move[] = [...sighting, { ...ride(43), type: 'river' }];
  expect(whereabouts(ferry, [], FULL_GAME)).toEqual(whereabouts(hidden, [], FULL_GAME));
  expect(readTrail(ferry, [], FULL_GAME)).toBe(readTrail(hidden, [], FULL_GAME));
});

it('escapeRoutes_blockedOrUnaffordable_countsDistinctWaysOut', () => {
  const here = { ...fugitive, position: 1, secretTickets: 0, busTickets: 0, undergroundTickets: 0 };
  const guard = { ...detective, position: 8 };
  expect(escapeRoutes([here, guard])).toBe(1);
  expect(escapeRoutes([{ ...here, secretTickets: 1 }, guard])).toBe(3);
  const pier = [...GAME_GRAPH.values()].find((node) => node.river?.length);
  if (!pier) throw new Error('missing pier');
  expect(escapeRoutes([{ ...here, position: pier.id, secretTickets: 1 }])).toBe(
    new Set([...(pier.taxi ?? []), ...(pier.bus ?? []), ...(pier.underground ?? []), ...(pier.river ?? [])]).size
  );
});

it('pulse_fewerExitsAndLessTime_acceleratesWithinBounds', () => {
  const beats = [pulse(2, 4, null), pulse(1, 4, null), pulse(1, 2, null), pulse(1, 1, 'watch'), pulse(1, 1, 'final')];
  for (const [i, beat] of beats.entries()) {
    if (i) expect(beat.interval).toBeLessThan(beats[i - 1].interval);
    expect(beat.interval).toBeGreaterThanOrEqual(400);
    expect(beat.strength).toBeLessThanOrEqual(1);
  }
});
