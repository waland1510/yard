// @vitest-environment jsdom
import * as THREE from 'three';
import { everyVehicle } from '../../test/every-vehicle';
import { installFakeCanvas } from '../../test/fake-canvas';
import { installMatchMedia } from '../../test/match-media';
import { createDreamSlide } from '../dream-slide';
import type { Footing } from '../footing';
import type { NextStop } from '../ride-stage';
import { createRoomFooting } from '../room-footing';
import { createVehicle } from '../vehicle-factory';
import type { VehicleHandle } from '../vehicle-kit';
import { DOORWAY, MAT, MOUTH, SLIDE_ROOM, SLIDE_SOLIDS, TOWER } from './room-slide-plan';

const FRAME = 16;
const OPEN_GROUND = { ready: true, floorAt: () => 0, crowding: () => 0 } as unknown as Footing;
const INSIDE = [0, -2.2] as const;

beforeAll(everyVehicle);
beforeEach(() => {
  installFakeCanvas();
  installMatchMedia(false);
  vi.useFakeTimers({
    toFake: ['setTimeout', 'clearTimeout', 'performance', 'requestAnimationFrame', 'cancelAnimationFrame'],
  });
});
afterEach(() => {
  vi.useRealTimers();
});

interface Options {
  from?: readonly [x: number, z: number];
  buildingMs?: number;
  back?: VehicleHandle | null;
  fails?: boolean;
}

function trip({ from = INSIDE, buildingMs = 900, back = createDreamSlide(9, false), fails = false }: Options = {}) {
  const scene = new THREE.Scene();
  const vehicle = createDreamSlide(7, false);
  vehicle.group.position.set(2.4, 0, -11);
  vehicle.group.rotation.y = 0.7;
  scene.add(vehicle.group);
  const street = new THREE.Group();
  street.visible = false;
  if (back) {
    back.group.position.set(-6, 0, 14);
    back.group.rotation.y = -2;
    street.add(back.group);
  }
  const camera = new THREE.PerspectiveCamera();
  vehicle.group.updateWorldMatrix(true, false);
  camera.position.copy(vehicle.group.localToWorld(new THREE.Vector3(from[0], 1.84, from[1])));
  camera.lookAt(vehicle.group.localToWorld(new THREE.Vector3(from[0], 1.7, 9)));
  camera.updateMatrixWorld(true);

  const phases: string[] = [];
  const controller = new AbortController();
  const rider: { carrier: THREE.Object3D | null; footing: Footing | null } = { carrier: null, footing: null };
  const shoulders = new THREE.Matrix4();
  function ride() {
    if (!rider.carrier) return;
    rider.carrier.updateWorldMatrix(true, false);
    rider.carrier.matrixWorld.clone().multiply(shoulders).decompose(camera.position, camera.quaternion, camera.scale);
    camera.updateMatrixWorld(true);
  }
  function light() {
    let there = { level: 0, solid: false };
    vehicle.group.parent?.traverse((part) => {
      if (part instanceof THREE.Mesh && part.name === 'veil' && part.visible)
        there = { level: part.material.opacity, solid: part.material.depthWrite };
    });
    return there;
  }
  const reveal = vi.fn(() => {
    street.visible = true;
  });
  const changeStreets = vi.fn(async (): Promise<NextStop> => {
    scene.add(street);
    await new Promise((resolve) => setTimeout(resolve, buildingMs));
    if (fails) throw new Error('no such street');
    return { back: back ?? undefined, vehicles: back ? [back] : [], footing: OPEN_GROUND, reveal };
  });
  const world = { scene, camera, setRoofs: vi.fn(), setBackdrop: vi.fn(), prepareHidden: vi.fn(async () => undefined) };
  const stage = {
    world,
    vehicle,
    parked: [vehicle],
    footing: OPEN_GROUND,
    from: 7,
    snowing: false,
    signal: controller.signal,
    setPhase: (phase: string) => phases.push(phase),
    walkIn(carrier: THREE.Object3D, footing: Footing) {
      Object.assign(rider, { carrier, footing });
      carrier.updateWorldMatrix(true, false);
      shoulders.copy(carrier.matrixWorld).invert().multiply(camera.matrixWorld);
    },
    turnBy: vi.fn(),
    changeStreets,
  };
  const end = { over: false, error: null as unknown };
  const done = vehicle.travel?.(stage).then(
    () => {
      end.over = true;
    },
    (error: unknown) => {
      Object.assign(end, { over: true, error });
    }
  );
  async function pass(enough: () => boolean | undefined = () => false, limit = 3000) {
    for (let i = 0; i < limit && !end.over; i++) {
      await vi.advanceTimersByTimeAsync(FRAME);
      ride();
      if (enough()) return;
    }
  }
  const at = (place: VehicleHandle) => place.group.worldToLocal(camera.position.clone());
  const left = () => scene.getObjectByName('veil') ?? scene.getObjectByName('flume') ?? null;
  return {
    vehicle,
    back,
    camera,
    phases,
    controller,
    rider,
    light,
    reveal,
    changeStreets,
    world,
    end,
    done,
    pass,
    at,
    left,
  };
}

const ahead = (camera: THREE.Camera, { group }: VehicleHandle) =>
  camera.getWorldDirection(new THREE.Vector3()).applyQuaternion(group.quaternion.clone().invert());

describe('slideRide', () => {
  it('travel_toTheNextStop_goesThroughEveryPhaseAndChangesStreetsOnce', async () => {
    const way = trip();
    await way.pass();
    expect(way.end).toEqual({ over: true, error: null });
    expect(way.changeStreets).toHaveBeenCalledTimes(1);
    expect(way.reveal).toHaveBeenCalledTimes(1);
    expect(way.phases).toEqual(['boarding', 'riding', 'arriving', 'alighting']);
  });

  it('travel_whenTheStreetGoes_onlyTheSlideIsInView', async () => {
    const way = trip();
    await way.pass(() => way.changeStreets.mock.calls.length > 0);
    const eyes = way.at(way.vehicle);
    expect(eyes.z - MOUTH.z).toBeLessThan(0.5);
    expect(ahead(way.camera, way.vehicle).z).toBeLessThan(-0.99);
    expect(way.rider.carrier).toBeNull();
  });

  it('travel_whenTheNextStreetAppears_isInTheLight', async () => {
    const way = trip();
    let seen = way.light();
    way.reveal.mockImplementation(() => {
      seen = way.light();
    });
    await way.pass();
    expect(seen).toEqual({ level: 1, solid: true });
    expect(way.light().level).toBe(0);
  });

  it('travel_whileTheNextStreetIsNotReady_goesOnAndOnWithoutAnEndInSight', async () => {
    const way = trip({ buildingMs: 16_000 });
    const moves: number[] = [];
    let before = new THREE.Vector3();
    await way.pass(() => {
      const eyes = way.at(way.vehicle);
      if (performance.now() > 5000) moves.push(eyes.distanceTo(before));
      before = eyes;
      expect(way.light().level).toBe(0);
      return performance.now() > 16_000;
    });
    expect(way.reveal).not.toHaveBeenCalled();
    expect(Math.min(...moves)).toBeGreaterThan(0.1);
    await way.pass();
    expect(way.end).toEqual({ over: true, error: null });
  });

  it('travel_onTheWay_letsOneLookRoundButNotWalkOff', async () => {
    const way = trip();
    await way.pass(() => way.rider.carrier !== null);
    const { footing } = way.rider;
    const [foothold] = [footing?.floorAt(0, 0, -0.92)];
    expect(foothold).toBeCloseTo(-0.92);
    expect(footing?.floorAt(0.4, 0, -0.92)).toBeNull();
  });

  it('travel_onArrival_leavesOneStandingOnTheMatInFrontOfTheStreet', async () => {
    const way = trip();
    await way.pass();
    if (!way.back) throw new Error('no way back');
    const eyes = way.at(way.back);
    expect(eyes.x).toBeCloseTo(MAT.x, 1);
    expect(eyes.z).toBeCloseTo(MAT.z, 1);
    expect(createRoomFooting(SLIDE_ROOM.solids).floorAt(eyes.x, eyes.z, MAT.top)).toBeCloseTo(eyes.y - 1.7, 2);
    expect(ahead(way.camera, way.back).z).toBeGreaterThan(0.98);
  });

  it('travel_downTheNextTower_neverStartsOrStopsWithAJolt', async () => {
    const way = trip();
    const { back } = way;
    if (!back) throw new Error('no way back');
    const paces: number[] = [];
    let before: THREE.Vector3 | null = null;
    await way.pass(() => {
      if (way.reveal.mock.calls.length === 0) return false;
      const eyes = way.at(back);
      if (before) paces.push((eyes.distanceTo(before) / FRAME) * 1000);
      before = eyes;
      return false;
    });
    expect(Math.max(...paces)).toBeLessThan(6);
    for (let i = 1; i < paces.length; i++) expect(Math.abs(paces[i] - paces[i - 1])).toBeLessThan(0.7);
  });

  it.each([
    ['front', [0.4, 0.9]],
    ['mat', [MAT.x, MAT.z]],
    ['queue', [-1.35, -0.5]],
    ['door', [0, -1.2]],
    ['edge', [0, -2.8]],
  ] as const)('travel_fromThe_%s_walksInThroughTheDoor', async (_, from) => {
    const way = trip({ from });
    const spots: THREE.Vector3[] = [];
    await way.pass(() => {
      if (way.changeStreets.mock.calls.length > 0) return true;
      spots.push(way.at(way.vehicle));
      return false;
    });
    const walls = SLIDE_SOLIDS.filter(({ min, max }) => max.y > 2 && min.y < 1 && min.z < DOORWAY.front);
    for (const spot of spots) for (const wall of walls) expect(wall.containsPoint(spot)).toBe(false);
    const crossing = spots.filter(({ z }) => z < DOORWAY.front && z > TOWER.z + 1);
    for (const { x } of crossing) expect(Math.abs(x)).toBeLessThan(DOORWAY.half - 0.15);
  });

  it('travel_whenItIsOver_leavesNothingOfItsOwnBehind', async () => {
    const way = trip();
    await way.pass();
    expect(way.left()).toBeNull();
    expect(way.rider.carrier?.children).toEqual([]);
    expect(way.rider.carrier?.parent).toBe(way.back?.group);
    expect(way.world.setBackdrop).toHaveBeenLastCalledWith(null);
  });

  it.each([0, 600, 1300, 2400, 5000, 8000, 11_000])('travel_skippedAfter%dMs_stopsAtOnceAndTidiesUp', async (ms) => {
    const way = trip();
    let passed = 0;
    await way.pass(() => {
      passed += FRAME;
      return passed > ms;
    });
    const phases = [...way.phases];
    way.controller.abort();
    await vi.advanceTimersByTimeAsync(0);
    expect(way.end).toEqual({ over: true, error: null });
    expect(way.left()).toBeNull();
    expect(way.phases).toEqual(phases);
    expect(way.world.setBackdrop).toHaveBeenLastCalledWith(null);
  });

  it('travel_forSomebodyWhoWantsStillness_onlyFadesFromPlaceToPlace', async () => {
    installMatchMedia(true);
    const way = trip();
    const levels: number[] = [];
    const start = way.at(way.vehicle);
    await way.pass(() => {
      levels.push(way.light().level);
      if (way.reveal.mock.calls.length === 0) expect(way.at(way.vehicle).distanceTo(start)).toBeLessThan(0.01);
      return false;
    });
    const thickest = levels.indexOf(1);
    expect(thickest).toBeGreaterThan(20);
    for (let i = 1; i < thickest; i++) expect(levels[i]).toBeGreaterThanOrEqual(levels[i - 1]);
    for (let i = levels.lastIndexOf(1) + 1; i < levels.length; i++)
      expect(levels[i]).toBeLessThanOrEqual(levels[i - 1]);
    expect(way.changeStreets).toHaveBeenCalledTimes(1);
    expect(way.phases).toEqual(['boarding', 'riding', 'arriving', 'alighting']);
    if (way.back)
      expect(way.at(way.back).distanceTo(new THREE.Vector3(MAT.x, MAT.top + 1.7, MAT.z))).toBeLessThan(0.05);
  });

  it('travel_noSlideLeadsBack_showsTheStreetAndLeavesTheRestToThePage', async () => {
    const way = trip({ back: null });
    await way.pass();
    expect(way.end).toEqual({ over: true, error: null });
    expect(way.reveal).toHaveBeenCalledTimes(1);
    expect(way.phases).toEqual(['boarding', 'riding']);
    expect(way.left()).toBeNull();
  });

  it('travel_backIsSomethingElse_leavesOneAtItsDoor', async () => {
    const camper = createVehicle('bus', 9, 'barbie');
    const way = trip({ back: camper });
    await way.pass();
    const [door] = camper.entrance?.way(new THREE.Vector3(0, 1.7, 6)).slice(-1) ?? [];
    expect(way.at(camper).distanceTo(door)).toBeLessThan(0.05);
    expect(way.phases.at(-1)).toBe('alighting');
  });

  it('travel_theNextStreetCannotBeBuilt_tellsThePageAndTidiesUp', async () => {
    const way = trip({ fails: true });
    await way.pass();
    expect(way.end.error).toEqual(new Error('no such street'));
    expect(way.left()).toBeNull();
    expect(way.reveal).not.toHaveBeenCalled();
  });
});
