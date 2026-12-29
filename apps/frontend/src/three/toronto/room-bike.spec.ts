// @vitest-environment jsdom
import * as THREE from 'three';
import { installFakeCanvas } from '../../test/fake-canvas';
import { installMatchMedia } from '../../test/match-media';
import { visit } from '../../test/room-visit';
import { CloseUp } from '../close-up';
import { mergeStatic } from '../merge-static';
import { createRoomFooting } from '../room-footing';
import { addEveningDetails } from '../vehicle-assembly';
import { isInside, type VehicleHandle } from '../vehicle-kit';
import { BIKE_ENTRANCE, BIKE_ROOM, RIDER } from './room-bike-plan';
import { createCityBike } from './vehicle-bike';
import { RADIUS } from './vehicle-bike-frame';

const [UPRIGHT, SADDLE] = [1.7, 1.53];
const CLOSE = 0.2;
const [KERB, DOCK] = [-2.4, -0.1];
const outside = (x: number, z: number) => new THREE.Vector3(x, UPRIGHT, z);

const triangles = ({ geometry }: THREE.Mesh) => (geometry.index?.count ?? geometry.attributes.position.count) / 3;
const isMesh = (part: THREE.Object3D): part is THREE.Mesh => part instanceof THREE.Mesh;

function closeUpsOf(vehicle: VehicleHandle): CloseUp[] {
  const found: CloseUp[] = [];
  vehicle.group.traverse((part) => {
    if (part instanceof CloseUp) found.push(part);
  });
  return found;
}

function parked(bike: VehicleHandle): THREE.Group {
  const street = new THREE.Group();
  bike.group.position.set(2.4, 0, -11);
  bike.group.rotation.y = Math.PI;
  addEveningDetails(bike);
  mergeStatic(bike.group, (mesh) => mesh === bike.hitMesh);
  street.add(bike.group);
  street.updateMatrixWorld(true);
  return street;
}

function wheelsOf(bike: VehicleHandle): THREE.Bone[] {
  const wheels: THREE.Bone[] = [];
  bike.group.traverse((part) => {
    if (part instanceof THREE.Bone && Math.abs(part.rotation.x - 3 / RADIUS) < 1e-6) wheels.push(part);
  });
  return wheels;
}

describe('createCityBike', () => {
  let bike: VehicleHandle;
  beforeEach(() => {
    installFakeCanvas();
    installMatchMedia(false);
    bike = createCityBike(7);
  });

  it.each([
    ['TheKerb', KERB, -1.9],
    ['TheDock', DOCK, -2.1],
  ])('createCityBike_from%s_letsOneOntoTheSaddleAndOffAgain', (_, x, z) => {
    const [on, off] = visit(bike, outside(x, z), [
      [RIDER.x, RIDER.z],
      [x, z],
    ]);
    expect(on.off).toBeLessThan(CLOSE);
    expect(on.eye.y).toBeCloseTo(SADDLE, 1);
    expect(off.off).toBeLessThan(CLOSE);
    expect(off.eye.y).toBeCloseTo(UPRIGHT, 1);
  });

  it.each([
    ['TheTerminal', [0.42, -2.6], [0.42, 0]],
    ['TheOtherBikes', [-1.6, 1], [1, 1]],
    ['ItsFrontWheel', [-2, -0.9], [0, -0.9]],
  ] as const)('createCityBike_through%s_letsNobodyWalk', (_, [x, z], to) => {
    const [end] = visit(bike, outside(x, z), [to]);
    expect(end.off).toBeGreaterThan(0.4);
  });

  it('createCityBike_onTheWay_keepsOneInTheSaddle', () => {
    for (const aim of [
      [KERB, -1.9],
      [DOCK, -2.1],
      [RIDER.x, -3],
      [RIDER.x, 0],
    ] as const) {
      const [end] = visit(bike, RIDER.clone(), [aim], { shut: true });
      expect(Math.hypot(end.eye.x - RIDER.x, end.eye.z - RIDER.z)).toBeLessThan(0.1);
      expect(end.eye.y).toBeCloseTo(SADDLE, 1);
    }
  });

  it('createCityBike_besideIt_isNotInTheSaddle', () => {
    const { solids, gates = [], seats } = BIKE_ROOM;
    const shut = createRoomFooting([...solids, ...gates], seats);
    const crowding = (x: number) => shut.crowding(x, RIDER.z, shut.floorAt(x, RIDER.z, 0.08) ?? 0);
    expect(crowding(RIDER.x)).toBe(0);
    for (const x of [-0.3, 0.3]) expect(crowding(RIDER.x + x)).toBeGreaterThan(0);
  });

  it.each([
    ['InTheSaddle', RIDER.x, SADDLE, RIDER.z, true],
    ['BesideIt', RIDER.x - 0.62, UPRIGHT, RIDER.z, false],
    ['ThreeMetresOn', RIDER.x, UPRIGHT, RIDER.z + 3, false],
    ['AtTheTerminal', 0.42, UPRIGHT, -1.9, false],
  ] as const)('isInside_%s_is%s', (_, x, y, z, inside) => {
    bike.group.updateWorldMatrix(true, false);
    expect(isInside(bike, bike.group.localToWorld(new THREE.Vector3(x, y, z)))).toBe(inside);
  });

  it('createCityBike_gettingOn_endsInTheSaddleFromAnywhere', () => {
    for (const [x, z] of [
      [-3, 1],
      [-2, -3],
      [2, -3],
      [2, 1],
      [0.6, -4],
      [-0.4, 3],
    ]) {
      const from = outside(x, z);
      const path = [...BIKE_ENTRANCE.way(from), ...BIKE_ENTRANCE.inside(from)];
      expect(path[path.length - 1].distanceTo(RIDER)).toBeLessThan(1e-6);
      const solid = [...(BIKE_ENTRANCE.solids ?? [])];
      for (const [i, to] of path.entries()) {
        const before = path[i - 1] ?? from;
        for (let k = 0; k <= 20; k++) {
          const spot = before
            .clone()
            .lerp(to, k / 20)
            .setY(0.7);
          expect(solid.some((box) => box.containsPoint(spot))).toBe(false);
        }
      }
    }
  });

  it('createCityBike_ridingOff_leavesTheDockWhereItIs', () => {
    const street = parked(bike);
    const { room, group } = bike;
    const before = group.children.length;
    room?.doors?.(0.4);
    const dock = street.getObjectByName('bike-dock');
    expect(dock?.children.length).toBeGreaterThanOrEqual(6);
    expect(group.children.length + (dock?.children.length ?? 0)).toBe(before);
    group.position.z -= 9;
    street.updateMatrixWorld(true);
    expect(dock?.getWorldPosition(new THREE.Vector3()).z).toBe(-11);
    group.position.z += 9;
    room?.doors?.(1);
    expect(street.getObjectByName('bike-dock')).toBeUndefined();
    expect(group.children.length).toBe(before);
  });

  it('createCityBike_whenItIsScrapped_freesWhatItLeftBehind', () => {
    const street = parked(bike);
    bike.room?.doors?.(0);
    const freed = vi.fn();
    street.getObjectByName('bike-dock')?.traverse((part) => {
      if (isMesh(part)) part.geometry.addEventListener('dispose', freed);
    });
    bike.group.traverse((part) => {
      if (isMesh(part)) part.geometry.dispose();
    });
    expect(freed.mock.calls.length).toBeGreaterThanOrEqual(5);
    expect(street.getObjectByName('bike-dock')).toBeUndefined();
  });

  it('createCityBike_onTheRoad_turnsItsWheelsAndItsPedals', () => {
    parked(bike);
    bike.room?.roll?.(3);
    expect(wheelsOf(bike)).toHaveLength(2);
    const pedals = () => {
      const seen: number[] = [];
      bike.group.updateMatrixWorld(true);
      bike.group.traverse((part) => {
        if (part instanceof THREE.Bone && part.matrixAutoUpdate)
          seen.push(part.getWorldPosition(new THREE.Vector3()).y);
      });
      return seen;
    };
    const before = pedals();
    bike.room?.roll?.(5);
    const moved = pedals().filter((y, i) => Math.abs(y - before[i]) > 0.02);
    expect(moved).toHaveLength(2);
  });

  it('createCityBike_onceMerged_isStillABikeOfItsOwn', () => {
    parked(bike);
    const skinned: THREE.SkinnedMesh[] = [];
    bike.group.traverse((part) => {
      if (part instanceof THREE.SkinnedMesh) skinned.push(part);
    });
    expect(skinned).toHaveLength(4);
  });

  it.each([
    ['fine', true, 24_000],
    ['plain', false, 8_000],
  ])('createCityBike_%s_staysWithinItsBudgetNearby', (_, fine, most) => {
    const near = closeUpsOf(createCityBike(7, fine));
    let sum = 0;
    for (const closeUp of near) {
      closeUp.ready();
      closeUp.traverse((part) => {
        if (isMesh(part)) sum += triangles(part);
      });
    }
    expect(near).toHaveLength(2);
    expect(sum).toBeLessThan(most);
  });

  it('createCityBike_ofItsRider_showsNothingToWhoStandsBesideIt', () => {
    const street = parked(bike);
    const rider = closeUpsOf(bike).find((closeUp) => {
      closeUp.ready();
      return closeUp.getObjectByName('rider');
    });
    const camera = new THREE.PerspectiveCamera();
    const seenFrom = (x: number, y: number, z: number) => {
      camera.position.copy(bike.group.localToWorld(new THREE.Vector3(x, y, z)));
      camera.updateMatrixWorld(true);
      street.updateMatrixWorld(true);
      rider?.update(camera);
      return rider?.children.some(({ visible }) => visible);
    };
    expect(seenFrom(RIDER.x, RIDER.y, RIDER.z)).toBe(true);
    expect(seenFrom(RIDER.x - 0.5, UPRIGHT, RIDER.z)).toBe(false);
    expect(seenFrom(RIDER.x, UPRIGHT + 0.08, RIDER.z)).toBe(false);
    expect(seenFrom(RIDER.x, 1.1, RIDER.z)).toBe(false);
  });
});
