import type { Point } from './street-kit';
import { StreetKit } from './street-kit';

const SIZE: Point = [1, 1, 1];
const SIDES_AND_TOP = 4;

function sides(draw: (kit: StreetKit) => void): number {
  const kit = new StreetKit(true);
  draw(kit);
  return kit.layer('trim').size / 6;
}

describe('box', () => {
  it('box_onTheGround_isOnlyOpenBelow', () => {
    expect(sides((kit) => kit.box('trim', 0, [0, 0, 0], SIZE))).toBe(SIDES_AND_TOP + 1);
  });

  it('box_overhead_isClosedAllRound', () => {
    expect(sides((kit) => kit.box('trim', 0, [0, 2, 0], SIZE))).toBe(6);
    expect(sides((kit) => kit.at(0, 2, 0, 0, () => kit.box('trim', 0, [0, 0, 0], SIZE)))).toBe(6);
  });

  it('box_tallAndThin_countsAsAPostThatStandsOnSomething', () => {
    expect(sides((kit) => kit.box('trim', 0, [0, 2, 0], [0.2, 1, 0.2]))).toBe(5);
  });

  it.each([
    ['relief', SIDES_AND_TOP + 1],
    ['tooth', SIDES_AND_TOP],
    ['shelved', SIDES_AND_TOP],
  ] as const)('%s_overhead_leavesOutWhatIsCovered', (kind, count) => {
    expect(sides((kit) => kit[kind]('trim', 0, [0, 2, 0], SIZE))).toBe(count);
  });
});

describe('frontage', () => {
  const inAHouse = (at: Point, yaw = 0) =>
    sides((kit) =>
      kit.at(0, 0, -20, 0, () => kit.frontage(() => kit.at(0, 0, 0, yaw, () => kit.box('trim', 0, at, SIZE))))
    );

  it('frontage_whatStandsOutOfAWallOrInAPorch_isClosed', () => {
    expect(inAHouse([0, 3, 2])).toBe(6);
    expect(inAHouse([0, 0, -0.5])).toBe(5);
  });

  it('frontage_whatLiesBehindTheWallOverhead_hasNeitherBackNorBottom', () => {
    expect(inAHouse([0, 3, -2])).toBe(SIDES_AND_TOP);
  });

  it('frontage_whatIsTurnedAwayFromTheRoad_isClosed', () => {
    expect(inAHouse([0, 3, 2], Math.PI)).toBe(6);
  });
});

describe('reach', () => {
  it('box_atTheFarEndOfAStreet_leavesOutTheSideThatFacesAway', () => {
    expect(sides((kit) => kit.box('trim', 0, [0, 0, -80], SIZE))).toBe(SIDES_AND_TOP);
    expect(sides((kit) => kit.at(0, 0, 80, Math.PI, () => kit.box('trim', 0, [0, 0, 0], SIZE)))).toBe(SIDES_AND_TOP);
    expect(sides((kit) => kit.at(80, 0, 0, 0, () => kit.box('trim', 0, [0, 0, 0], SIZE)))).toBe(SIDES_AND_TOP);
  });

  it('box_wherePeopleWalk_showsEverySide', () => {
    for (const at of [
      [0, 0, -40],
      [40, 0, 0],
      [28, 0, 28],
    ] as const)
      expect(sides((kit) => kit.box('trim', 0, at, SIZE))).toBe(5);
  });
});
