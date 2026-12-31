import type { Broadcast } from '@yard/shared-utils';
import { nodeDisplayName } from '../core/map-data';
import { THEME_NAMES } from '../core/theme-registry';
import { coverage, highlightSince, openingPositions } from './coverage';

const feed: Broadcast = {
  theme: 'classic',
  length: 'quick',
  finished: true,
  winner: 'detectives',
  detectives: [
    { role: 'detective1', node: 46 },
    { role: 'detective2', node: 109 },
  ],
  moves: [
    { round: 1, role: 'culprit', ticket: 'secret', double: false, node: null },
    { round: 1, role: 'detective1', ticket: 'taxi', double: false, node: 13 },
    { round: 2, role: 'culprit', ticket: 'bus', double: true, node: 46 },
    { round: 3, role: 'culprit', ticket: 'secret', double: false, node: null },
    { round: 3, role: 'detective1', ticket: 'underground', double: false, node: 1 },
    { round: 4, role: 'culprit', ticket: 'taxi', double: false, node: 87 },
    { round: 4, role: 'detective1', ticket: 'bus', double: false, node: 46 },
  ],
};

it.each(THEME_NAMES)('coverage_hiddenMoveIn%s_usesNeitherThePreviousSightingNorTheFuture', (theme) => {
  const current = { ...feed, theme };
  const frame = coverage(current, 3);
  expect(frame.shot).toEqual({ focus: null, replay: true, trail: null, pins: [{ role: 'detective1', node: 13 }] });
  expect(frame.commentary).not.toContain(nodeDisplayName(46, theme));
  expect(frame.title).not.toBe(coverage(current, null).title);
  expect(frame).toEqual(
    coverage({ ...current, moves: feed.moves.slice(0, 4), detectives: [], finished: false, winner: null }, 3)
  );
  expect(coverage(current, 5).shot.focus).toEqual({ role: 'culprit', node: 87, from: null });
});

it('coverage_pursuit_tracksOnlyPublicDetectiveLegs', () => {
  const frame = coverage(feed, 4);
  expect(frame.shot.focus).toEqual({ role: 'detective1', node: 1, from: 13 });
  expect(frame.moment).toBe('near');
  expect(highlightSince({ ...feed, moves: feed.moves.slice(0, 5) }, 1)).toBe(2);
  expect(highlightSince({ ...feed, moves: feed.moves.slice(0, 5) }, 3)).toBe(4);
  expect(highlightSince({ ...feed, moves: feed.moves.slice(0, 4) }, 2)).toBeNull();
});

it('coverage_waitingForPlayers_hasNoSuspectOrFocus', () => {
  const { shot } = coverage({ ...feed, finished: false, moves: [] }, null);
  expect(shot.pins).toEqual(feed.detectives);
  expect(shot.focus).toBeNull();
});

it('coverage_firstLeg_usesOnlyStartsObservedBeforeTheDetectiveMoved', () => {
  const starts = openingPositions({ ...feed, moves: [], detectives: [{ role: 'detective1', node: 5 }] });
  expect(coverage(feed, 1, starts).shot.focus?.from).toBe(5);
  expect(coverage(feed, 1, openingPositions(feed)).shot.focus?.from).toBeNull();
  expect(coverage(feed, 4, starts).shot.focus?.from).toBe(13);
  expect(coverage(feed, 1, starts).nextReveal).toBe(2);
  expect(coverage(feed, 1, starts).sighting).toBeNull();
});

it('coverage_publicClue_isDatedAndChangesOnlyOnASighting', () => {
  const hidden = coverage(feed, 3);
  expect(hidden.sighting).toEqual({ round: 2, node: 46 });
  expect(hidden.shot.trail).toBeNull();
  const chase = coverage(feed, 4);
  expect(chase.nextReveal).toBe(4);
  expect(chase.shot.trail).toEqual(hidden.sighting);
  expect(chase.shot.pins.some(({ role }) => role === 'culprit')).toBe(false);
  expect(chase.origin).toBe(nodeDisplayName(13, 'classic'));
  expect(coverage(feed, 5).sighting).toEqual({ round: 4, node: 87 });
});
