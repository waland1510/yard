// @vitest-environment jsdom
import * as THREE from 'three';
import { lookAround } from '../test/clear-view';
import { everyVehicle } from '../test/every-vehicle';
import { installFakeCanvas } from '../test/fake-canvas';
import { installMatchMedia } from '../test/match-media';
import { DINING_CAR } from './capitol/room-dining-car';
import { furnished } from './interior';
import { tubeCarriage } from './room-tube';
import { subwayCarriage } from './toronto/room-subway';
import { createVehicle } from './vehicle-factory';
import type { VehicleKind } from './vehicle-kit';

beforeAll(everyVehicle);
beforeAll(() => {
  installFakeCanvas();
  installMatchMedia(true);
});

const NEAR = 0.06;
const TRIPS = 20;

describe('the view inside', () => {
  it.each([
    ['classic', 'taxi', 0.29, 0.29],
    ['classic', 'bus', 0.42, 2.24],
    ['classic', 'river', 0.56, 1.21],
    ['toronto', 'taxi', 0.08, 0.08],
    ['toronto', 'bus', 0.42, 0.42],
    ['toronto', 'river', 0.5, 2.5],
    ['barbie', 'taxi', 0.34, 0.34],
    ['barbie', 'bus', 0.5, 0.5],
    ['barbie', 'underground', 0.1, 0.3],
    ['barbie', 'river', 0.12, 2.1],
    ['hunger-games', 'taxi', 0.655, 0.655],
    ['hunger-games', 'bus', 0.62, 0.98],
    ['hunger-games', 'river', 0.5, 1.2],
    ['harry-potter', 'bus', 0.42, 3.94],
  ] as [string, VehicleKind, number, number][])(
    '%s_%s_goesThroughNothingOnAnyFloorFrom%dTo%d',
    (theme, kind, lowest, highest) => {
      const { group, room, entrance } = createVehicle(kind, 1, theme);
      const start = entrance?.inside(new THREE.Vector3(3, 1.7, 0)).at(-1);
      if (!room || !start) throw new Error(`${group.name} has no room`);
      const stopped = lookAround(group, room, start, { trips: TRIPS, near: NEAR, shut: false });
      const moving = lookAround(group, room, start, { trips: TRIPS, near: NEAR, shut: true });
      expect([...stopped.troubles, ...moving.troubles]).toEqual([]);
      expect(moving.floors[0]).toBeCloseTo(lowest, 1);
      expect(moving.floors[1]).toBeCloseTo(highest, 1);
    }
  );

  it.each([
    ['tube', tubeCarriage],
    ['subway', subwayCarriage],
    ['dining car', DINING_CAR],
  ])('%s_inACarriage_goesThroughNothing', (_, { interior, room }) => {
    const group = new THREE.Group();
    group.add(furnished(interior, true).inside);
    const middle = new THREE.Vector3(0, 1.7, 0);
    expect(lookAround(group, room, middle, { trips: TRIPS, near: NEAR, shut: true }).troubles).toEqual([]);
  });
});
