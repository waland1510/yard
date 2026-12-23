// @vitest-environment jsdom

import { cleanup, fireEvent, render } from '@testing-library/react';
import { ALL_EDGES, ALL_NODE_IDS } from '../game/london-coords';
import { installMatchMedia } from '../test/match-media';
import { makeRng } from '../three/rng';
import { at, frameOf } from './geometry';
import { Traffic } from './traffic';
import { carryOn, type RideKind, secondsFor, setOff, type Trip } from './traffic-routes';

const WHOLE = frameOf(ALL_NODE_IDS, 0);
const KINDS: readonly RideKind[] = ['taxi', 'bus', 'underground', 'river'];
const onTheLine = (kind: RideKind, { from, to }: Trip) =>
  ALL_EDGES.some((edge) => edge.kind === kind && edge.a === Math.min(from, to) && edge.b === Math.max(from, to));

function drive(kind: RideKind, legs: number, view = WHOLE): Trip[] {
  const random = makeRng(7);
  const trips: Trip[] = [];
  let trip = setOff(kind, view, random);
  while (trip && trips.length < legs) {
    trips.push(trip);
    trip = carryOn(kind, trip, view, random);
  }
  return trips;
}

describe('traffic', () => {
  beforeEach(() => installMatchMedia());
  afterEach(cleanup);

  it.each(KINDS)('traffic_by%s_keepsToRealConnectionsAndNeverJumps', (kind) => {
    const trips = drive(kind, 200);
    expect(trips).toHaveLength(200);
    trips.forEach((trip, i) => {
      expect(onTheLine(kind, trip)).toBe(true);
      expect(secondsFor(kind, trip)).toBeGreaterThan(2);
      if (i > 0) expect(trip.from).toBe(trips[i - 1].to);
    });
  });

  it('traffic_onTheRiver_turnsBackOnlyWhereTheLineEnds', () => {
    const ends = [118, 194];
    const trips = drive('river', 40);
    trips.slice(1).forEach((trip, i) => {
      if (trip.to === trips[i].from) expect(ends).toContain(trip.from);
    });
  });

  it('traffic_inASmallView_staysInSight', () => {
    const view = { x: 750, y: 300, width: 330, height: 330 };
    for (const { from, to } of drive('taxi', 60, view)) {
      for (const node of [from, to]) {
        expect(Math.abs(at(node).x - view.x)).toBeLessThanOrEqual(165);
        expect(Math.abs(at(node).y - view.y)).toBeLessThanOrEqual(165);
      }
    }
  });

  it('setOff_whereNoLineRuns_staysHome', () => {
    expect(setOff('river', { x: 100, y: 100, width: 200, height: 200 }, makeRng(1))).toBeNull();
  });

  it('traffic_whenARideArrives_setsOffAgainFromTheSameStop', () => {
    const { container } = render(<Traffic view={WHOLE} small />);
    const rides = () => [...container.querySelectorAll<HTMLElement>('.traffic-ride')];
    expect(rides()).toHaveLength(4);
    const [ride] = rides();
    const arrived = [ride.style.getPropertyValue('--x2'), ride.style.getPropertyValue('--y2')];
    const over = new Event('webkitAnimationEnd', { bubbles: true });
    Object.assign(over, { animationName: 'traffic-ride' });
    fireEvent(ride, over);
    const [next] = rides();
    expect(next).not.toBe(ride);
    expect([next.style.getPropertyValue('--x1'), next.style.getPropertyValue('--y1')]).toEqual(arrived);
  });

  it('traffic_withReducedMotion_staysOffTheBoard', () => {
    installMatchMedia(true);
    const { container } = render(<Traffic view={WHOLE} small={false} />);
    expect(container.childElementCount).toBe(0);
  });
});
