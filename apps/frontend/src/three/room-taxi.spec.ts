// @vitest-environment jsdom
import * as THREE from 'three';
import { installFakeCanvas } from '../test/fake-canvas';
import { walkThrough } from '../test/walk-through';
import { CloseUp } from './close-up';
import { mergeStatic } from './merge-static';
import type { Room, VehicleHandle } from './vehicle-kit';
import { createTaxi } from './vehicle-taxi';

const CLOSE = 0.2;
const FLOOR = 0.4;
const SIDES = [1, -1] as const;

beforeEach(() => installFakeCanvas());
afterEach(() => vi.restoreAllMocks());

function cab(fine = true) {
  const vehicle = createTaxi(7, {}, fine);
  mergeStatic(vehicle.group, (object) => object === vehicle.hitMesh);
  if (!vehicle.room || !vehicle.entrance) throw new Error('nobody can get in');
  return { vehicle, room: vehicle.room, entrance: vehicle.entrance };
}

const beside = (side: number) => new THREE.Vector3(side * 3, 1.7, 0);
const swing = ({ entrance }: Pick<VehicleHandle, 'entrance'>, side: number) =>
  entrance?.open?.(beside(side)) ?? (() => undefined);
const shut = ({ room }: Pick<VehicleHandle, 'room'>) => room?.doors?.(0);

const withStreet = (room: Room): Room => ({
  ...room,
  solids: [...room.solids, new THREE.Box3(new THREE.Vector3(-9, -1, -9), new THREE.Vector3(9, 0.05, 9))],
});

describe('the room of a taxi', () => {
  it.each(SIDES)('taxiRoom_throughTheOpenDoorOnSide%i_leadsToTheBackSeatAndOutAgain', (side) => {
    const { vehicle, room, entrance } = cab();
    swing(vehicle, side)(1);
    const start = entrance.inside(beside(side)).at(-1) ?? new THREE.Vector3();
    const way = walkThrough(withStreet(room), start, [
      [side * 0.3, -0.62],
      [side * 1.6, -0.6],
      [side * 0.3, -0.62],
      [side * 0.3, -1.25],
    ]);
    for (const { off } of way) expect(off).toBeLessThan(CLOSE);
    expect(way[1].eye.y).toBeCloseTo(0.05 + 1.7, 1);
    expect(way[3].eye.y).toBeCloseTo(1.34, 1);
  });

  it('taxiRoom_whileItDrives_letsOneSlideAcrossTheBackSeatAndOntoTheFoldingSeat', () => {
    const { room, entrance } = cab();
    const start = entrance.inside(beside(1)).at(-1) ?? new THREE.Vector3();
    const [far, near, stooped, folding] = walkThrough(room, start, [
      [-0.4, -1.27],
      [0.4, -1.27],
      [0, -0.65],
      [-0.37, -0.3],
    ]);
    for (const { off } of [far, near, stooped, folding]) expect(off).toBeLessThan(CLOSE);
    for (const { eye } of [far, near, folding]) expect(eye.y - FLOOR).toBeCloseTo(0.94, 1);
    expect(stooped.eye.y).toBeGreaterThan(near.eye.y + 0.05);
  });

  it.each([
    ['a door', 1.6, -0.5],
    ['the other door', -1.6, -0.5],
    ['the driver', -0.1, 1],
    ['the boot', 0, -2.4],
  ])('taxiRoom_whileItDrives_doesNotLetOneOutThrough_%s', (_, x, z) => {
    const { room } = cab();
    const [{ eye }] = walkThrough(room, new THREE.Vector3(0, 1.4, -0.7), [[x, z]]);
    expect(Math.abs(eye.x)).toBeLessThan(0.62);
    expect(eye.z).toBeGreaterThan(-1.5);
    expect(eye.z).toBeLessThan(-0.15);
  });

  it('taxiRoom_gates_areAmongTheSolidsAndGoWithTheirDoors', () => {
    const { vehicle, room } = cab();
    expect(room.gates).toHaveLength(2);
    for (const gate of room.gates ?? []) expect(room.solids).toContain(gate);
    const [left, right] = room.gates ?? [];
    const before = left.clone();
    swing(vehicle, 1)(1);
    expect(left.isEmpty()).toBe(true);
    expect(right.isEmpty()).toBe(false);
    shut(vehicle);
    expect(left).toEqual(before);
  });
});

function isBodywork({ hitMesh }: VehicleHandle, part: THREE.Object3D): part is THREE.Mesh {
  for (let at: THREE.Object3D | null = part; at; at = at.parent) if (at instanceof CloseUp) return false;
  return part instanceof THREE.Mesh && part !== hitMesh;
}

describe('the doors of a taxi', () => {
  const draws = ({ group }: VehicleHandle) => {
    let meshes = 0;
    group.traverse((part) => {
      if (part instanceof THREE.Mesh) meshes++;
    });
    return meshes;
  };
  const leafOf = ({ group }: VehicleHandle, side: number) =>
    group.getObjectByName('taxi-door')?.children.find(({ position }) => Math.sign(position.x) === side);

  it.each([true, false])('taxiDoor_openedAgain_isTheSameDoor (fine %s)', (fine) => {
    const { vehicle } = cab(fine);
    swing(vehicle, 1)(1);
    const once = draws(vehicle);
    shut(vehicle);
    swing(vehicle, 1)(1);
    expect(draws(vehicle)).toBe(once);
    expect(leafOf(vehicle, 1)?.rotation.y).toBeLessThan(-1);
    expect(leafOf(vehicle, -1)?.rotation.y).toBeCloseTo(0);
  });

  it('taxiDoor_thatStandsOpen_neitherSlamsNorMovesWhenSomebodyComesBack', () => {
    const { vehicle } = cab();
    swing(vehicle, 1)(1);
    const wide = leafOf(vehicle, 1)?.rotation.y;
    const again = swing(vehicle, 1);
    for (const t of [0, 0.4, 1]) {
      again(t);
      expect(leafOf(vehicle, 1)?.rotation.y).toBeCloseTo(wide ?? 0);
    }
  });

  it('taxiDoor_onceSomebodyHasWalkedAway_shutsBehindThem', () => {
    vi.useFakeTimers();
    const { vehicle, room } = cab();
    swing(vehicle, 1)(1);
    vehicle.group.updateMatrixWorld(true);
    const camera = new THREE.PerspectiveCamera();
    const watchFrom = (x: number) => {
      camera.position.set(x, 1.7, 0);
      camera.updateMatrixWorld();
      for (let picture = 0; picture < 60; picture++) {
        vi.advanceTimersByTime(16);
        vehicle.group.traverse((part) => {
          if (part instanceof THREE.LOD) part.update(camera);
        });
      }
      return Math.abs(leafOf(vehicle, 1)?.rotation.y ?? 0);
    };
    expect(watchFrom(2.5)).toBeCloseTo(1.187, 2);
    expect(room.gates?.some((gate) => gate.isEmpty())).toBe(true);
    expect(watchFrom(6)).toBe(0);
    expect(room.gates?.some((gate) => gate.isEmpty())).toBe(false);
    vi.useRealTimers();
  });

  it.each(SIDES)('taxiDoors_afterSomebodyGotInOnSide%i_shutForTheRideAndOpenToThePavement', (side) => {
    const { vehicle, room } = cab();
    const turned = (at: number) => Math.abs(leafOf(vehicle, at)?.rotation.y ?? 0);
    swing(vehicle, side)(1);
    for (const open of [1, 0.7, 0.3, 0]) {
      room.doors?.(open);
      expect(turned(side)).toBeCloseTo(1.187 * open, 2);
      expect(turned(-side)).toBe(0);
    }
    for (const open of [0.2, 0.8, 1]) room.doors?.(open);
    expect(turned(1)).toBeCloseTo(1.187, 2);
    expect(turned(-1)).toBe(0);
  });

  it.each(SIDES)('taxiDoor_onSide%i_leavesAnOpeningInTheBodywork', (side) => {
    const { vehicle } = cab();
    const seen = () => {
      vehicle.group.updateMatrixWorld(true);
      const ray = new THREE.Raycaster(new THREE.Vector3(side * 1.2, 0.7, -0.5), new THREE.Vector3(-side, 0, 0), 0, 0.6);
      return ray.intersectObject(vehicle.group, true).filter(({ object }) => isBodywork(vehicle, object)).length;
    };
    expect(seen()).toBeGreaterThan(0);
    const open = swing(vehicle, side);
    expect(seen()).toBeGreaterThan(0);
    open(1);
    expect(seen()).toBe(0);
    open(0);
    expect(seen()).toBeGreaterThan(0);
  });

  it('taxiDoor_ofACabSomebodyLooksAt_opensItsOutlineToo', () => {
    const { vehicle } = cab();
    vehicle.setHover(true);
    swing(vehicle, 1)(1);
    vehicle.group.updateMatrixWorld(true);
    const outline = vehicle.group.children.filter(({ name }) => name === 'vehicle-focus');
    const ray = new THREE.Raycaster(new THREE.Vector3(0, 0.95, -0.5), new THREE.Vector3(1, 0, 0), 0, 1.2);
    expect(ray.intersectObjects(outline, true)).toHaveLength(0);
    shut(vehicle);
    vehicle.group.updateMatrixWorld(true);
    expect(ray.intersectObjects(outline, true).length).toBeGreaterThan(0);
  });

  it('taxiDoor_whileShut_changesNothingAboutTheOutsideOfTheCab', () => {
    const { vehicle } = cab();
    const bodywork = () => {
      const around = new THREE.Box3();
      vehicle.group.updateMatrixWorld(true);
      vehicle.group.traverse((part) => {
        if (isBodywork(vehicle, part)) around.expandByObject(part, true);
      });
      return around;
    };
    const before = bodywork();
    for (const side of SIDES) swing(vehicle, side)(0);
    const after = bodywork();
    expect(after.min.distanceTo(before.min)).toBeLessThan(0.01);
    expect(after.max.distanceTo(before.max)).toBeLessThan(0.01);
  });
});

it('taxiMeter_everyFewStreets_asksForMore', () => {
  const { vehicle, room } = cab();
  const beside = new THREE.PerspectiveCamera();
  vehicle.group.updateMatrixWorld(true);
  const figures: THREE.BufferAttribute[] = [];
  vehicle.group.traverse((part) => {
    if (part instanceof THREE.LOD) part.update(beside);
    if (part.name === 'taxi-meter' && part instanceof THREE.Mesh) figures.push(part.geometry.attributes.color);
  });
  const shown = () => Array.from(figures[0].array).join();
  const fare = shown();
  room.roll?.(20);
  expect(shown()).toBe(fare);
  room.roll?.(400);
  expect(shown()).not.toBe(fare);
});
