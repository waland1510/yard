// @vitest-environment jsdom
import * as THREE from 'three';
import { installFakeCanvas } from '../test/fake-canvas';
import { survey } from '../test/set-contract';
import { glanceAt } from './cab-mirror-art';
import { createCabin } from './cabin';
import { bladeAngle } from './cabin-glass';
import type { CabinTrip } from './cabin-inside';
import { doorsApart } from './cabin-tube';

beforeEach(installFakeCanvas);
afterEach(() => {
  vi.restoreAllMocks();
});

const RIDES = [
  ['classic', 'taxi'],
  ['classic', 'bus'],
  ['classic', 'underground'],
  ['classic', 'river'],
  ['harry-potter', 'bus'],
  ['barbie', 'taxi'],
  ['barbie', 'bus'],
  ['barbie', 'river'],
  ['hunger-games', 'taxi'],
  ['hunger-games', 'bus'],
  ['hunger-games', 'underground'],
  ['hunger-games', 'river'],
  ['toronto', 'taxi'],
  ['toronto', 'bus'],
  ['toronto', 'underground'],
  ['toronto', 'river'],
] as const;

const trip = (theme: CabinTrip['theme'], kind: CabinTrip['kind'], steady = false): CabinTrip => ({
  kind,
  theme,
  hushed: false,
  place: 'Harbour Steps',
  stop: 49,
  raining: true,
  steady,
});

function board(theme: CabinTrip['theme'], kind: CabinTrip['kind'], steady = false) {
  const scene = new THREE.Scene();
  const cabin = createCabin(scene, trip(theme, kind, steady));
  if (!cabin) throw new Error(`no cabin for the ${theme} ${kind}`);
  return { scene, cabin };
}

describe.each(RIDES)('cabin of the %s %s', (theme, kind) => {
  const visit = () => {
    const { scene, cabin } = board(theme, kind);
    return { scene, ...survey({ group: scene, dispose: () => cabin.dispose() }) };
  };

  it('cabin_builtTwice_isTheSameWithoutRealLights', () => {
    const { plan, lights } = visit();
    expect(visit().plan).toEqual(plan);
    expect(lights).toBe(0);
  });

  it('cabin_disposed_leavesTheSceneAndFreesEverything', () => {
    const { scene, draws, left } = visit();
    expect(draws).toBeGreaterThan(2);
    expect(left).toEqual([]);
    expect(scene.children).toHaveLength(0);
  });
});

it.each([
  ['harry-potter', 'taxi'],
  ['harry-potter', 'river'],
  ['barbie', 'underground'],
] as const)('createCabin_%sTravelsBy%sWithoutACabin_returnsNull', (theme, kind) => {
  const scene = new THREE.Scene();
  expect(createCabin(scene, trip(theme, kind))).toBeNull();
  expect(scene.children).toHaveLength(0);
});

it('cabin_followingTheCamera_staysRoundTheEye', () => {
  const { scene, cabin } = board('classic', 'taxi');
  const camera = new THREE.PerspectiveCamera();
  camera.position.set(12, 1.6, -40);
  cabin.follow(camera, 0.4);
  const [group] = scene.children;
  expect(group.position.distanceTo(camera.position)).toBeLessThan(0.02);
  cabin.follow(camera, 0.4, 1);
  expect(group.position.distanceTo(camera.position)).toBeGreaterThan(0.3);
});

it('cabin_reducedMotion_sitsStillAtEveryMoment', () => {
  const { scene, cabin } = board('classic', 'bus', true);
  const camera = new THREE.PerspectiveCamera();
  const places = [0.3, 1.1, 2.7].map((seconds) => {
    cabin.follow(camera, seconds);
    return [...scene.children[0].position.toArray(), ...scene.children[0].quaternion.toArray()].map(
      (value) => Math.round(value * 1e6) / 1e6 + 0
    );
  });
  expect(places[1]).toEqual(places[0]);
  expect(places[2]).toEqual(places[0]);
});

it('bladeAngle_overOneSweep_goesFromOneSideToTheOtherAndBack', () => {
  const wipers = { pivots: [], length: 0.5, from: -1, to: 1.2, seconds: 0.8 };
  expect(bladeAngle(wipers, 0)).toBeCloseTo(-1);
  expect(bladeAngle(wipers, 0.8)).toBeCloseTo(1.2);
  expect(bladeAngle(wipers, 1.6)).toBeCloseTo(-1);
});

it('doorsApart_fromBoardingToArrival_closeForTheRideAndOpenAtTheStop', () => {
  expect(doorsApart(0, null)).toBe(1);
  expect(doorsApart(9, null)).toBe(0);
  expect(doorsApart(9, 0)).toBe(0);
  expect(doorsApart(12, 3)).toBe(1);
});

it('glanceAt_throughTheRide_looksForYouWinksAndEndsOnTheRoad', () => {
  const glances = Array.from({ length: 600 }, (_, i) => glanceAt(i / 100));
  const story = glances.filter((glance, i) => glance !== glances[i - 1]);
  expect(story).toEqual(['left', 'ahead', 'blink', 'ahead', 'wink', 'ahead', 'right', 'ahead']);
});
