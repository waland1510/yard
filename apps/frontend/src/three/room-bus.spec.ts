// @vitest-environment jsdom
import * as THREE from 'three';
import { walkThrough } from '../test/walk-through';
import { BUS_ROOM, busInterior } from './room-bus';

const PLATFORM = new THREE.Vector3(0.66, 2.08, -3.45);
const [LOWER, UPPER] = [0.42, 2.24];
const CLOSE = 0.2;

describe('BUS_ROOM', () => {
  it('BUS_ROOM_downTheAisle_leadsPastTheSeatsAndBack', () => {
    const way = walkThrough(BUS_ROOM, PLATFORM, [
      [0.62, -2.7],
      [0, -2.2],
      [0, 1.9],
      [0, -2.2],
      [0.66, -3.4],
    ]);
    for (const { off } of way) expect(off).toBeLessThan(CLOSE);
    expect(way[2].eye.y - LOWER).toBeCloseTo(1.63, 1);
  });

  it('BUS_ROOM_upTheStairs_leadsToTheFrontOfTheTopDeckAndDownAgain', () => {
    const way = walkThrough(BUS_ROOM, PLATFORM, [
      [-0.82, -3.43],
      [-0.76, -2.5],
      [0, -1.9],
      [0, 3.3],
      [0, -1.9],
      [-0.76, -2.5],
      [-0.82, -3.43],
      [0.66, -3.45],
    ]);
    for (const { off } of way) expect(off).toBeLessThan(CLOSE);
    expect(way[3].eye.y - UPPER).toBeGreaterThan(1.4);
    expect(way[7].eye.y).toBeCloseTo(PLATFORM.y, 1);
  });

  it.each([
    [
      'lower',
      LOWER,
      [
        [0.62, -2.7],
        [0, 0.5],
        [0.6, 0.5],
      ],
    ],
    [
      'upper',
      UPPER,
      [
        [-0.82, -3.43],
        [-0.76, -2.5],
        [0, -1.3],
        [0.6, -1.3],
      ],
    ],
  ] as const)('BUS_ROOM_%sSeat_sitsDown', (_, deck, places) => {
    const [stood, sat] = walkThrough(BUS_ROOM, PLATFORM, places).slice(-2);
    expect(sat.off).toBeLessThan(CLOSE);
    expect(sat.eye.y - deck).toBeLessThan(1.3);
    expect(stood.eye.y - deck).toBeGreaterThan(1.4);
  });

  it('BUS_ROOM_towardsTheDriver_endsAtTheBulkhead', () => {
    const [, , end] = walkThrough(BUS_ROOM, PLATFORM, [
      [0.62, -2.7],
      [0, -2.2],
      [0, 3.4],
    ]);
    expect(end.eye.z).toBeLessThan(2.4);
  });
});

describe('busInterior', () => {
  it('busInterior_advertsOnTheTopDeck_hangBetweenTheWindowsAndTheVault', () => {
    const sheets = busInterior.parts.flatMap(({ prints }) => prints?.() ?? []);
    const adverts = sheets.flatMap((sheet) => {
      sheet.computeBoundingBox();
      const { min, max } = sheet.boundingBox ?? new THREE.Box3();
      return min.y > UPPER + 0.8 && max.z - min.z > 0.6 ? [{ low: min.y, high: max.y }] : [];
    });
    expect(adverts.length).toBeGreaterThan(5);
    for (const { low, high } of adverts) {
      expect(low).toBeGreaterThan(3.571);
      expect(high).toBeLessThan(3.8);
    }
  });
});
