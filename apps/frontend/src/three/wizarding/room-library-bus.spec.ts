// @vitest-environment jsdom
import * as THREE from 'three';
import { installFakeCanvas } from '../../test/fake-canvas';
import { installMatchMedia } from '../../test/match-media';
import { walkThrough } from '../../test/walk-through';
import { FRONT, REAR } from '../bus-plan';
import { busShell } from '../bus-shell';
import { furnished } from '../interior';
import type { Room } from '../vehicle-kit';
import { libraryInterior } from './room-library-bus';
import { LIGHT } from './room-library-decks';
import {
  ARCH_END,
  ARCH_IN,
  BULKHEAD,
  CORNER,
  DECKS,
  DOOR,
  HATCH,
  HOUSINGS,
  halfAt,
  LEDGE,
  LIBRARIAN,
  LIBRARY_ROOM,
  NOSE,
  READERS,
  TAIL,
  TELESCOPE,
  TORTOISE,
  TROLLEYS,
} from './room-library-plan';
import { libraryPrints } from './room-library-prints';

const PLATFORM = new THREE.Vector3(0.66, 2.08, -3.45);
const CLOSE = 0.2;
type Place = readonly [x: number, z: number];

const LOWER_AISLE: readonly Place[] = [
  [0.43, -2.75],
  [0, -2.2],
];
const TO_MIDDLE: readonly Place[] = [
  [-0.82, -3.43],
  [-0.8, -2.75],
  [0, -2.35],
];
const TO_TOP: readonly Place[] = [
  [0.78, -2.3],
  [0.78, -3.4],
  [-0.45, -3.4],
  [-0.2, -2.6],
];
const round = (side: 1 | -1): readonly Place[] => [
  [side * 0.1, -1.0],
  [side * 0.76, -0.9],
  [side * 0.76, 0.9],
  [0, 0.96],
];
const DOWNSTAIRS: readonly Place[] = [
  [0.43, -2.75],
  [0.66, -3.45],
];

const walk = (places: readonly Place[], room: Room = LIBRARY_ROOM) => walkThrough(room, PLATFORM, places);
const thereAndBack = (places: readonly Place[]) => [...places, ...places.slice(0, -1).reverse(), DOWNSTAIRS[1]];
const WAYS: Record<0 | 1 | 2, { rear: readonly Place[]; front: readonly Place[] }> = {
  0: {
    rear: [...LOWER_AISLE, [0, -1.6]],
    front: [...LOWER_AISLE, [0.35, -0.6], [0.35, 0.9]],
  },
  1: {
    rear: [...TO_MIDDLE, [0, -1.6]],
    front: [...TO_MIDDLE, ...round(1), [0, 2]],
  },
  2: {
    rear: [...TO_MIDDLE, ...TO_TOP, [0, -1.6]],
    front: [...TO_MIDDLE, ...TO_TOP, ...round(1), [0, 2]],
  },
};

describe('LIBRARY_ROOM', () => {
  it('LIBRARY_ROOM_alongTheLowerDeck_leadsToTheCounterAndTheTeaAndOutAgain', () => {
    const way = walk([...WAYS[0].front, [-0.35, 1.05], [0.45, 1.9], [0.35, 0.9], [0, -1.6], ...DOWNSTAIRS]);
    for (const [i, { off }] of way.entries()) expect(off, `place ${i}`).toBeLessThan(CLOSE);
    for (const { eye } of way.slice(2, -2)) expect(eye.y - DECKS[0].floor).toBeCloseTo(1.61, 1);
    expect(way.at(-1)?.eye.y).toBeCloseTo(PLATFORM.y, 1);
  });

  it('LIBRARY_ROOM_underTheCocoon_nodsAndStandsUpAgain', () => {
    const [before, under, after] = walk([...LOWER_AISLE, [0, -0.6], [0, 0], [0, 0.9]])
      .slice(2)
      .map(({ eye }) => eye.y - DECKS[0].floor);
    expect(under).toBeLessThan(before - 0.08);
    expect(under).toBeGreaterThan(1.4);
    expect(after).toBeCloseTo(before, 1);
  });

  it('LIBRARY_ROOM_upBothFlights_leadsToTheTopDeckAndAllTheWayDown', () => {
    const { front } = WAYS[2];
    const way = walk(thereAndBack(front));
    for (const [i, { off }] of way.entries()) expect(off, `place ${i}`).toBeLessThan(CLOSE);
    expect(way[2].eye.y - DECKS[1].floor).toBeCloseTo(1.51, 1);
    expect(way[front.length - 1].eye.y - DECKS[2].floor).toBeGreaterThan(1.5);
    expect(way.at(-1)?.eye.y).toBeCloseTo(PLATFORM.y, 1);
  });

  it.each([
    ['middle', [...TO_MIDDLE], DECKS[1].floor + 1.45],
    ['top', [...TO_MIDDLE, ...TO_TOP], DECKS[2].floor + 1.3],
  ] as [string, Place[], number][])('LIBRARY_ROOM_onThe%sDeck_goesAllRoundTheWell', (_, up, lowest) => {
    const way = walk([...up, ...round(1), ...[...round(-1)].reverse(), ...up.slice(-1)]).slice(up.length);
    for (const [i, { off, eye }] of way.entries()) {
      expect(off, `place ${i}`).toBeLessThan(CLOSE);
      expect(eye.y, `place ${i}`).toBeGreaterThan(lowest);
    }
  });

  it('LIBRARY_ROOM_atTheFrontWindows_isReachedOnBothUpperDecks', () => {
    const middle = walk([...WAYS[1].front, [0, 2.9]]).at(-1);
    const top = walk([...WAYS[2].front, [-0.1, 2.85]]).at(-1);
    for (const end of [middle, top]) expect(end?.off).toBeLessThan(CLOSE);
  });

  it('LIBRARY_ROOM_everySeat_isReachedAndLowersTheEyes', () => {
    const { seats = [] } = LIBRARY_ROOM;
    const decks = new Set<number>();
    for (const seat of seats) {
      const { x, z } = seat.getCenter(new THREE.Vector3());
      const deck = DECKS.findIndex(({ floor }) => Math.abs(floor - seat.min.y) < 0.01);
      if (deck !== 0 && deck !== 1 && deck !== 2) throw new Error(`a seat hangs at ${seat.min.y}`);
      decks.add(deck);
      const near = Math.min(Math.abs(x), 0.88) * Math.sign(x);
      const way = walk([...(z < 0 ? WAYS[deck].rear : WAYS[deck].front), [0, z > 2.7 ? 2.75 : z], [near, z]]);
      const last = way.at(-1);
      expect(last?.off, `seat at ${x} ${z} on deck ${deck}`).toBeLessThan(CLOSE);
      expect(last?.eye.y, `seat at ${x} ${z} on deck ${deck}`).toBeCloseTo(seat.max.y - 0.12, 1);
    }
    expect([...decks].sort()).toEqual([0, 1, 2]);
  });

  it.each([
    ['librarian', [...WAYS[0].front], [LIBRARIAN.x, LIBRARIAN.z]],
    ['driver', [...WAYS[0].front], [0.4, 3.2]],
    ['tortoise', [...WAYS[0].rear], [TORTOISE.x, TORTOISE.z]],
    ['books', [...WAYS[0].front, [-0.3, 0]], [-1.0, 0]],
    ['cocoon', [...WAYS[1].rear, [0, -0.9]], [0, 0.6]],
    ['trolley', [...WAYS[1].rear], [TROLLEYS[0].x, TROLLEYS[0].z]],
    ['map', [...WAYS[1].front], [-0.9, 1.7]],
    ['hatch', [...WAYS[2].rear], [0.8, -2.7]],
    ...READERS.map(({ side, z }, i) => [`reader ${i}`, z < 0 ? WAYS[2].rear : WAYS[2].front, [side * 0.8, z]] as const),
    ['telescope', [...WAYS[2].front], [TELESCOPE.x, TELESCOPE.z]],
  ] as [string, readonly Place[], Place][])('LIBRARY_ROOM_intoThe%s_isNoWay', (_, way, into) => {
    expect(walk([...way, into]).at(-1)?.off).toBeGreaterThan(0.25);
  });

  it('LIBRARY_ROOM_withItsGatesShut_keepsEverybodyOnBoard', () => {
    const { gates = [], solids } = LIBRARY_ROOM;
    const shut = { ...LIBRARY_ROOM, solids: [...solids, ...gates] };
    const street: Place[] = [
      [1.8, -3.45],
      [0.66, -4.6],
    ];
    for (const place of street) {
      expect(walk([place], shut)[0].off).toBeGreaterThan(0.6);
      expect(walk([...LOWER_AISLE, [0.43, -2.75], [0.66, -3.4], place], shut).at(-1)?.off).toBeGreaterThan(0.6);
    }
  });
});

describe('libraryInterior', () => {
  beforeEach(() => {
    installFakeCanvas();
    installMatchMedia(false);
  });

  const meshesOf = (fine: boolean) => {
    const { inside } = furnished(libraryInterior, fine);
    inside.ready();
    const meshes: THREE.Mesh[] = [];
    inside.traverse((part) => {
      if (part instanceof THREE.Mesh) meshes.push(part);
    });
    return meshes;
  };

  it.each([
    [true, 27_000],
    [false, 17_003],
  ])('libraryInterior_furnishedFine_%s_staysWithinItsMeans', (fine, most) => {
    const meshes = meshesOf(fine);
    const triangles = meshes.reduce(
      (sum, { geometry: { index, attributes } }) => sum + (index?.count ?? attributes.position.count) / 3,
      0
    );
    expect(triangles).toBeLessThanOrEqual(most);
    expect(meshes.length).toBeLessThanOrEqual(9);
  });

  it.each([true, false])('libraryInterior_furnishedFine_%s_staysInsideTheBodywork', (fine) => {
    const spot = new THREE.Vector3();
    const outside = new Set<string>();
    for (const { geometry } of meshesOf(fine)) {
      const { position } = geometry.attributes;
      for (let i = 0; i < position.count; i++) {
        const { x, y, z } = spot.fromBufferAttribute(position, i);
        if (Math.abs(x) > halfAt(y) + 0.061 || z < REAR || z > FRONT)
          outside.add(
            spot
              .toArray()
              .map((v) => v.toFixed(3))
              .join()
          );
      }
    }
    expect([...outside].slice(0, 12)).toEqual([]);
  });

  it.each([true, false])('libraryInterior_furnishedFine_%s_followsTheRoundCornersOfTheBody', (fine) => {
    const body = busShell(3);
    const outlines = new Map<number, THREE.Vector3[]>();
    const outlineAt = (height: number) => {
      const y = Math.round(height * 10) / 10;
      const known = outlines.get(y);
      if (known) return known;
      const across = Array.from({ length: 49 }, (_, i) => -1.2 + i * 0.05);
      const down = Array.from({ length: 81 }, (_, i) => 4 - i * 0.1);
      const made = [
        ...across.map((x) => body.at('front', x, y)),
        ...down.map((z) => body.at('left', z, y)),
        ...[...across].reverse().map((x) => body.at('rear', x, y)),
        ...[...down].reverse().map((z) => body.at('right', z, y)),
      ];
      outlines.set(y, made);
      return made;
    };
    const upToTheGlass = 0.985;
    const isWithin = (spot: THREE.Vector3) => {
      const outline = outlineAt(spot.y);
      const [x, z] = [spot.x * upToTheGlass, spot.z * 0.996];
      return outline.reduce((inside, a, i) => {
        const b = outline[(i + 1) % outline.length];
        const isCrossed = a.z > z !== b.z > z && x < ((b.x - a.x) * (z - a.z)) / (b.z - a.z) + a.x;
        return isCrossed ? !inside : inside;
      }, false);
    };
    const outside = new Set<string>();
    for (const { geometry } of meshesOf(fine)) {
      const { position } = geometry.attributes;
      for (let i = 0; i < position.count; i++) {
        const spot = new THREE.Vector3().fromBufferAttribute(position, i);
        const isAtACorner = Math.abs(spot.x) > 0.85 && (spot.z > 3.4 || spot.z < -3.4);
        if (isAtACorner && spot.y < 5.3 && !isWithin(spot))
          outside.add(
            spot
              .toArray()
              .map((v) => v.toFixed(2))
              .join()
          );
      }
    }
    expect([...outside].slice(0, 12)).toEqual([]);
  });

  it.each([true, false])('libraryInterior_furnishedFine_%s_leavesTheWheelArchesFree', (fine) => {
    const faces = outerFaces(fine);
    const inTheWay = HOUSINGS.flatMap(({ z0, z1 }) =>
      [1, -1].flatMap((side) =>
        along(z0 + 0.1, z1 === BULKHEAD ? ARCH_END - 0.1 : z1 - 0.1, 0.1).filter((z) => {
          const wheel = new THREE.Vector3(side * 1.22, 0.7, z);
          return isStopped(faces, wheel, new THREE.Vector3(side * (ARCH_IN + 0.1), 0.7, z));
        })
      )
    );
    expect(inTheWay).toEqual([]);
  });

  const outerFaces = (fine: boolean) =>
    meshesOf(fine).flatMap(({ geometry: { index, attributes } }) => {
      const count = index?.count ?? attributes.position.count;
      const corner = (i: number) => new THREE.Vector3().fromBufferAttribute(attributes.position, index?.getX(i) ?? i);
      return Array.from({ length: count / 3 }, (_, i) => [corner(i * 3), corner(i * 3 + 1), corner(i * 3 + 2)]).filter(
        (face) => face.some(({ x }) => Math.abs(x) > 0.7)
      );
    });
  const isStopped = (faces: readonly THREE.Vector3[][], from: THREE.Vector3, to: THREE.Vector3) => {
    const ray = new THREE.Ray(from, to.clone().sub(from).normalize());
    const [far, hit] = [from.distanceTo(to) + 0.06, new THREE.Vector3()];
    return faces.some(([a, b, c]) => ray.intersectTriangle(a, b, c, false, hit) && hit.distanceTo(from) < far);
  };
  const along = (from: number, to: number, step: number) => {
    const count = Math.ceil((to - from) / step);
    return Array.from({ length: count + 1 }, (_, i) => from + ((to - from) * i) / count);
  };

  it.each([true, false])('libraryInterior_furnishedFine_%s_leavesNoGapBetweenItsWalls', (fine) => {
    const faces = outerFaces(fine);
    const ends = [
      [DOOR, BULKHEAD],
      [TAIL[1] + CORNER, NOSE[1] - CORNER],
      [TAIL[2] + CORNER, NOSE[2] - CORNER],
    ] as const;
    const gaps = DECKS.flatMap(({ floor, ceiling }, deck) => {
      const [low, high] = LIGHT[deck];
      const top = deck === 2 ? 5.35 : ceiling;
      const heights = [floor + 0.02, floor + 0.4, low - 0.06, high + 0.05, (high + top) / 2, top - 0.01];
      return [1, -1].flatMap((side) =>
        along(ends[deck][0] + 0.004, ends[deck][1] - 0.004, 0.04).flatMap((z) =>
          heights
            .filter((y) => {
              const isAtAHousing = deck === 0 && y < LEDGE && HOUSINGS.some(({ z0, z1 }) => z > z0 && z < z1);
              const from = new THREE.Vector3(side * (isAtAHousing ? 0.66 : 0.86), y, z);
              const to = new THREE.Vector3(side * halfAt(y), y, z);
              const isStairwell = deck === 1 && side < 0 && z < DOOR;
              return !isStairwell && !isStopped(faces, from, to);
            })
            .map((y) => [side, y.toFixed(2), z.toFixed(3)].join())
        )
      );
    });
    expect(gaps).toEqual([]);
  });

  it.each([true, false])('libraryInterior_furnishedFine_%s_isClosedBesideTheUpperStairs', (fine) => {
    const faces = outerFaces(fine);
    const eye = new THREE.Vector3(0.95, 3.75, -2.31);
    const gaps = along(3.62, 4.4, 0.012).flatMap((y) =>
      along(TAIL[1] + CORNER, HATCH.z - 0.02, 0.1)
        .filter((z) => !isStopped(faces, eye, new THREE.Vector3(halfAt(y), y, z)))
        .map((z) => `${y.toFixed(3)},${z.toFixed(2)}`)
    );
    expect(gaps).toEqual([]);
  });

  it('TELESCOPE_alongItsTube_looksOutOfTheFrontWindow', () => {
    const { z, high, tilt } = TELESCOPE;
    const seen = DECKS[2].floor + high + Math.tan(tilt) * (NOSE[2] - z);
    expect(seen).toBeGreaterThan(LIGHT[2][0] + 0.05);
    expect(seen).toBeLessThan(LIGHT[2][1] - 0.05);
  });

  it('libraryPrints_itsSheet_isNoLargerThanTheOneBeforeIt', () => {
    const { width, height } = libraryPrints.picture().image as HTMLCanvasElement;
    expect(width).toBe(2048);
    expect(height).toBeLessThanOrEqual(1536);
  });
});
