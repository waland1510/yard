// @vitest-environment jsdom
import * as THREE from 'three';
import { CHINATOWN, landmarkScene, TOWER_BRIDGE } from '../core/map-data';
import { getActiveDirections } from '../game/connections';
import { installFakeCanvas } from '../test/fake-canvas';
import { levelCuts } from '../test/level-cuts';
import { installMatchMedia } from '../test/match-media';
import { buildIntersection } from './intersection';
import { buildStop } from './london-stops';
import type { QualityTier } from './post-processing';
import { ALL_DIRS } from './street-plan';

beforeEach(() => {
  installFakeCanvas();
  installMatchMedia(false);
});
afterEach(() => vi.restoreAllMocks());

const TIERS = ['high', 'low'] as const;
const CORNER_SHOPS = { soho: 49, east: 171 };

function hasShelter(id: number, fine: boolean) {
  const kept = <T>(made: T) => made;
  const stop = buildStop('bus', id, 'east', kept, kept, [], fine);
  const along = levelCuts(stop, [2], () => true).flatMap((cut) => cut.map(([x]) => x));
  return Math.max(...along) - Math.min(...along) > 2.5;
}

it('busStop_onEitherTier_hasAShelterInTheSamePlaces', () => {
  const sheltered = (fine: boolean) =>
    Array.from({ length: 199 }, (_, i) => i + 1).filter((id) => hasShelter(id, fine));
  const found = sheltered(true);
  expect(found.length).toBeGreaterThan(60);
  expect(found.length).toBeLessThan(160);
  expect(sheltered(false)).toEqual(found);
});

function cutsThroughTaxiBoards(id: number, quality: QualityTier) {
  const directions = getActiveDirections(id);
  const stops = Object.fromEntries([...directions].map((dir) => [dir, 'taxi' as const]));
  const { group, dispose } = buildIntersection(
    new THREE.Scene(),
    id,
    directions,
    undefined,
    stops,
    [],
    landmarkScene(id, 'classic'),
    { quality, life: false }
  );
  const boards = ALL_DIRS.flatMap((dir) => group.getObjectByName(`taxi-stop-${id}-${dir}`) ?? []);
  // The stops themselves are merged straight into the intersection.
  const cuts = levelCuts(group, [2.2, 2.45, 2.7], (part) => part.parent !== group);
  const through = boards.map((board) => {
    const box = new THREE.Box3().setFromObject(board).setFromCenterAndSize(board.position, new THREE.Vector3(1, 9, 1));
    return cuts.filter(([[ax, az], [bx, bz]]) =>
      Array.from({ length: 9 }, (_, i) => i / 8).some((t) =>
        box.containsPoint(new THREE.Vector3(ax + (bx - ax) * t, 0, az + (bz - az) * t))
      )
    ).length;
  });
  dispose();
  return through;
}

it.each(TIERS)('taxiBoard_on_%s_isNotCutByTheAwningsBehindIt', (quality) => {
  for (const id of [CORNER_SHOPS.soho, CORNER_SHOPS.east, CHINATOWN, TOWER_BRIDGE]) {
    const through = cutsThroughTaxiBoards(id, quality);
    expect(through.length).toBeGreaterThan(0);
    expect(through).toEqual(through.map(() => 0));
  }
});
