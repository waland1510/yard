import { type Place, wayOff, wayTo } from './arrival-way';

const TAIL = 4.5;
const FORWARD: Record<string, Place> = {
  north: { x: 2.4, z: -11, yaw: Math.PI },
  south: { x: -2.4, z: 20, yaw: 0 },
  east: { x: 11, z: 2.4, yaw: Math.PI / 2 },
  west: { x: -29, z: -2.4, yaw: -Math.PI / 2 },
};
const footing = (blocked: (x: number, z: number) => boolean) => ({
  floorAt: () => 0,
  crowding: (x: number, z: number) => (blocked(x, z) ? 1 : 0),
});
const ahead = ({ yaw }: Place) => ({ x: Math.sin(yaw), z: Math.cos(yaw) });
const beforeTheCrossing = (place: Place, { x, z }: Place) => -(x * ahead(place).x + z * ahead(place).z);

describe('wayTo', () => {
  it.each(Object.entries(FORWARD))('wayTo_%s_comesStraightThroughTheCrossingAndEndsInItsPlace', (_, place) => {
    const way = wayTo(
      place,
      TAIL,
      footing(() => false)
    );
    const [start, end] = [way.at(0), way.at(way.length)];
    expect(Math.hypot(end.x - place.x, end.z - place.z)).toBeLessThan(1e-9);
    expect(end.yaw).toBeCloseTo(place.yaw);
    expect(start.yaw).toBeCloseTo(place.yaw);
    expect(beforeTheCrossing(place, start)).toBeCloseTo(20);
    const lane = Math.abs((start.x - place.x) * ahead(place).z - (start.z - place.z) * ahead(place).x);
    expect(lane).toBeLessThan(1e-9);
  });

  it('wayTo_somebodyParkedAcrossTheCrossing_stopsShortOfThem', () => {
    const place = FORWARD.north;
    const parkedFrom = 24;
    const way = wayTo(
      place,
      TAIL,
      footing((x, z) => z > parkedFrom || Math.abs(x) > 5.2)
    );
    const { z } = way.at(0);
    expect(z + TAIL).toBeLessThanOrEqual(parkedFrom);
    expect(z).toBeGreaterThan(12);
  });

  it('wayTo_ownLaneTaken_comesFromTheOtherOneAndChangesOverAtTheCrossing', () => {
    const place = FORWARD.north;
    const way = wayTo(
      place,
      TAIL,
      footing((x, z) => z > 7 && x > 0.6)
    );
    expect(way.at(0).x).toBeLessThan(0);
    expect(way.at(0).z).toBeGreaterThan(12);
    let before = way.at(0);
    for (let s = 0.1; s <= way.length; s += 0.1) {
      const now = way.at(s);
      expect(Math.hypot(now.x - before.x, now.z - before.z)).toBeLessThan(0.13);
      const drift = Math.atan2(now.x - before.x, now.z - before.z);
      expect(Math.abs(Math.sin(drift - now.yaw))).toBeLessThan(0.14);
      before = now;
    }
    expect(before.x).toBeCloseTo(place.x, 1);
  });

  it('wayTo_changingLanes_hardlySwingsItsTailOut', () => {
    const place = FORWARD.north;
    const taken = footing((x, z) => z > 7 && x > 0.6);
    const way = wayTo(place, TAIL, taken);
    for (let s = 0; s <= way.length; s += 0.1) {
      const { x, yaw } = way.at(s);
      expect(Math.abs(x - Math.sin(yaw) * TAIL)).toBeLessThan(Math.abs(place.x) + 1);
    }
  });

  it('wayTo_nothingFreeBeyondTheCrossing_stillComesAFewMetres', () => {
    const way = wayTo(
      FORWARD.south,
      TAIL,
      footing((_, z) => z < -5)
    );
    expect(way.length).toBeGreaterThan(22);
    expect(way.at(0).z).toBeLessThan(0);
  });

  it('wayTo_behindTheStart_goesOnStraight', () => {
    const way = wayTo(
      FORWARD.south,
      TAIL,
      footing(() => false)
    );
    expect(way.at(-9).z).toBeCloseTo(way.at(0).z - 9);
  });
});

describe('passing', () => {
  const NARROW = 0.4;
  const IN_THE_MIDDLE = { x: 0, z: 0 };
  const aside = (place: Place, { x, z }: Place) =>
    (x - place.x) * Math.cos(place.yaw) - (z - place.z) * Math.sin(place.yaw);
  const along = (place: Place, { x, z }: Place) => (x - place.x) * ahead(place).x + (z - place.z) * ahead(place).z;

  it.each(Object.entries(FORWARD))('wayTo_%sPassing_keepsAsideUntilTheLastMetres', (_, place) => {
    const way = wayTo(
      place,
      1,
      footing(() => false),
      { passes: -1.1, sits: IN_THE_MIDDLE }
    );
    for (let s = 0; s < way.length; s += 0.25) {
      const now = way.at(s);
      if (along(place, now) < -6) expect(aside(place, now)).toBeCloseTo(-1.1, 1);
    }
    expect(aside(place, way.at(way.length))).toBeCloseTo(0);
    expect(way.at(way.length).yaw).toBeCloseTo(place.yaw, 1);
  });

  it.each(Object.entries(FORWARD))('wayOff_%s_isPastTheNextInLineBeforeItGetsThere', (_, place) => {
    const next = 9 - 2.5;
    const way = wayOff(place, { passes: -1.1, sits: IN_THE_MIDDLE });
    expect(way(0)).toEqual(place);
    expect(aside(place, way(next - NARROW))).toBeCloseTo(-1.1);
    let before = way(0);
    for (let s = 0.1; s < 12; s += 0.1) {
      const now = way(s);
      const drift = Math.atan2(now.x - before.x, now.z - before.z);
      expect(Math.abs(Math.sin(drift - now.yaw))).toBeLessThan(0.1);
      before = now;
    }
  });

  it.each(Object.entries(FORWARD))('wayTo_%sSomebodyBesideTheRiderAtTheStart_ridesRoundThem', (_, place) => {
    const sits = { x: -0.84, z: -1.8 };
    const road = footing(() => false);
    const rider = ({ x, z, yaw }: Place) => ({
      x: x + Math.cos(yaw) * sits.x + Math.sin(yaw) * sits.z,
      z: z - Math.sin(yaw) * sits.x + Math.cos(yaw) * sits.z,
    });
    const usual = wayTo(place, 1, road, { passes: -1.1, sits });
    const shopper = rider(usual.at(0));
    const apart = ({ x, z }: { x: number; z: number }) => Math.hypot(x - shopper.x, z - shopper.z);
    const crowd = { blocks: (x: number, z: number) => apart({ x, z }) < 0.49 };
    const polite = wayTo(place, 1, road, { passes: -1.1, sits }, crowd);
    for (let s = 0; s <= polite.length; s += 0.1) expect(apart(rider(polite.at(s)))).toBeGreaterThan(0.45);
  });
});
