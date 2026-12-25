// @vitest-environment jsdom
import * as THREE from 'three';
import { BAKER_STREET, landmarkScene, NATURAL_HISTORY_MUSEUM, OXFORD_CIRCUS } from '../core/map-data';
import type { ThemeName } from '../core/theme-registry';
import { getActiveDirections } from '../game/connections';
import { installFakeCanvas } from '../test/fake-canvas';
import { installMatchMedia } from '../test/match-media';
import { buildIntersection } from './intersection';
import { lampsUnder } from './lamp-light';
import type { QualityTier } from './post-processing';
import { STATION_FOOTPRINT } from './station-house';

beforeEach(() => {
  installFakeCanvas();
  installMatchMedia(false);
});
afterEach(() => vi.restoreAllMocks());

const streetWith = (
  id: number,
  stations: { x: number; z: number }[],
  quality: QualityTier,
  theme: ThemeName = 'classic'
) =>
  buildIntersection(new THREE.Scene(), id, getActiveDirections(id), undefined, {}, stations, landmarkScene(id), {
    quality,
    theme,
  });

describe.each(['high', 'low'] as const)('on %s', (quality) => {
  it('lamps_besideTheSecondStationOfARoad_standClearOfItsDoorsAndSign', () => {
    const second = { x: -18.6, z: -7.8 };
    const { group, dispose } = streetWith(BAKER_STREET, [{ x: -7.8, z: -11.2 }, { x: -11.2, z: 7.8 }, second], quality);
    group.updateMatrixWorld(true);
    const along = lampsUnder(group.getObjectByName('district-baker-street') ?? group)
      .map(({ position }) => position)
      .filter(({ x, z }) => x < -7 && z < 0 && z > second.z)
      .map(({ x }) => x);
    expect(along.length).toBeGreaterThan(1);
    expect(along.filter((x) => Math.abs(x - second.x) < STATION_FOOTPRINT.width / 2 + 0.5)).toEqual([]);
    dispose();
  });

  it('lamps_besideTwoStationsInARow_neverShareASpot', () => {
    const { group, dispose } = streetWith(
      OXFORD_CIRCUS,
      [
        { x: -11.2, z: 7.8 },
        { x: -18.6, z: 7.8 },
      ],
      quality
    );
    const spots = lampsUnder(group).map(({ position }) =>
      position
        .toArray()
        .map((at) => at.toFixed(1))
        .join(', ')
    );
    expect(spots.length).toBeGreaterThan(4);
    expect(spots.filter((spot, i) => spots.indexOf(spot) !== i)).toEqual([]);
    dispose();
  });

  it.each(['classic', 'harry-potter', 'barbie', 'hunger-games', 'toronto'] as const)(
    'court_besideAStationIn_%s_isPavedUpToItsHouses',
    (theme) => {
      const { group, dispose } = streetWith(NATURAL_HISTORY_MUSEUM, [{ x: -11.2, z: 7.8 }], quality, theme);
      group.updateMatrixWorld(true);
      const down = new THREE.Raycaster(new THREE.Vector3(), new THREE.Vector3(0, -1, 0), 0, 1.3);
      const bare = [
        [1.3, 23],
        [1.3, 25],
        [-12.5, 13],
        [-12.5, 19],
        [-12.5, 25],
        [11.5, 24],
      ].filter(([x, z]) => {
        down.ray.origin.set(x, 1.2, z);
        return down.intersectObject(group).length === 0;
      });
      expect(bare).toEqual([]);
      dispose();
    }
  );

  it('court_besideAStation_growsNoTreesInsideIt', () => {
    const station = new THREE.Box3(new THREE.Vector3(-14.3, 0.3, 7.9), new THREE.Vector3(-8.1, 5.6, 12.3));
    const { group, dispose } = streetWith(NATURAL_HISTORY_MUSEUM, [{ x: -11.2, z: 7.8 }], quality);
    group.updateMatrixWorld(true);
    const inside: string[] = [];
    const spot = new THREE.Vector3();
    for (const name of ['street-leaf', 'street-bark', 'street-iron', 'street-cutout', 'street-solid']) {
      const part = group.getObjectByName(name);
      if (!(part instanceof THREE.Mesh)) continue;
      const places = part.geometry.getAttribute('position');
      for (let i = 0; i < places.count; i++)
        if (station.containsPoint(spot.fromBufferAttribute(places, i).applyMatrix4(part.matrixWorld)))
          inside.push(name);
    }
    expect(inside).toEqual([]);
    dispose();
  });
});
