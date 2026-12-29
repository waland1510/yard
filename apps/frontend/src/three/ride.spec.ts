// @vitest-environment jsdom
import * as THREE from 'three';
import type { JourneyMode } from '../core/journey-timing';
import { installFakeCanvas } from '../test/fake-canvas';
import { installMatchMedia } from '../test/match-media';
import { playRide, type RideSetting } from './ride';
import type { Standing } from './step-out';
import { createTunnelRig } from './tunnel';
import type { VehicleHandle } from './vehicles';

vi.mock('./tunnel', () => ({
  TUBE_TUNNEL: { wall: 0, train: true },
  createTunnelRig: vi.fn(() => ({ group: new THREE.Group(), travel: vi.fn(), dispose: vi.fn() })),
}));

beforeEach(() => {
  vi.useFakeTimers();
  installMatchMedia();
});

afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
});

const STOP = new THREE.Vector3(7, 0, 3);

function ride(
  mode: JourneyMode,
  kind: VehicleHandle['kind'] = 'taxi',
  setting?: RideSetting,
  others?: readonly VehicleHandle[],
  stepOut?: () => Standing
) {
  const world = {
    camera: new THREE.PerspectiveCamera(),
    scene: new THREE.Scene(),
    prepare: vi.fn(async () => undefined),
    setBackdrop: vi.fn(),
  };
  const controller = new AbortController();
  const overlay = { signal: controller.signal, setFade: vi.fn(), setPhase: vi.fn() };
  const vehicle: VehicleHandle = {
    kind,
    group: new THREE.Group(),
    hitMesh: new THREE.Mesh(),
    hovered: false,
    setHover: vi.fn(),
    rideOffsetY: 0,
    rideForwardLocal: new THREE.Vector3(0, 0, -1),
    targetNodeId: 9,
  };
  const parked = {
    group: new THREE.Group(),
    hitMesh: new THREE.Mesh(new THREE.BoxGeometry(2, 3, 5).translate(0, 1.5, 0)),
  };
  parked.group.position.copy(STOP);
  parked.group.add(parked.hitMesh);
  parked.group.updateMatrixWorld(true);
  const rest = new THREE.Vector3(1, 1.6, 2);
  const swap = vi.fn(() => {
    world.camera.position.copy(rest);
    world.camera.quaternion.identity();
    return {
      kind,
      position: STOP,
      forward: new THREE.Vector3(1, 0, 0),
      hide: parked,
      establishingShot: true,
      stepOut,
    };
  });
  const done = playRide(world, vehicle, overlay, mode, swap, setting, others);
  return { world, controller, overlay, swap, done, parked, rest };
}

it('playRide_instant_swapsImmediatelyWithoutFramesOrSounds', async () => {
  const { done, swap, overlay, world } = ride('instant');
  expect(swap).toHaveBeenCalledOnce();
  await done;
  expect(overlay.setPhase).not.toHaveBeenCalled();
  expect(overlay.setFade).not.toHaveBeenCalled();
  expect(world.prepare).not.toHaveBeenCalled();
});

it('playRide_quick_fadesAcrossOneSwapWithoutEnteringTheTunnel', async () => {
  const { done, swap, overlay } = ride('quick', 'underground');
  await vi.advanceTimersByTimeAsync(110);
  expect(swap).not.toHaveBeenCalled();
  expect(overlay.setFade.mock.lastCall?.[0]).toBeGreaterThan(0);
  await vi.advanceTimersByTimeAsync(150);
  await done;
  expect(swap).toHaveBeenCalledOnce();
  expect(overlay.setFade).toHaveBeenLastCalledWith(0, 320);
  expect(overlay.setPhase).not.toHaveBeenCalled();
  expect(createTunnelRig).not.toHaveBeenCalled();
});

it('playRide_quickToAStreetNotReadyYet_staysDarkUntilItIs', async () => {
  const { done, swap, overlay, world } = ride('quick');
  let ready: (value: undefined) => void = vi.fn();
  world.prepare.mockReturnValue(
    new Promise((resolve) => {
      ready = resolve;
    })
  );
  await vi.advanceTimersByTimeAsync(2000);
  expect(swap).toHaveBeenCalledOnce();
  expect(overlay.setFade).toHaveBeenLastCalledWith(1);
  ready(undefined);
  await done;
  expect(overlay.setFade).toHaveBeenLastCalledWith(0, 320);
});

it.each([
  ['taxi', 100, 'boarding'],
  ['underground', 1100, 'riding'],
  ['river', 3000, 'arriving'],
  ['bus', 4400, 'alighting'],
] as const)('playRide_%sSkippedAt%smsDuring%s_restoresTheDestinationOnce', async (kind, elapsed, phase) => {
  const { done, swap, overlay, world, controller, parked, rest } = ride('cinematic', kind);
  await vi.advanceTimersByTimeAsync(elapsed);
  expect(overlay.setPhase).toHaveBeenLastCalledWith(phase);
  controller.abort();
  controller.abort();
  await vi.advanceTimersByTimeAsync(50);
  await done;
  expect(swap).toHaveBeenCalledOnce();
  expect(overlay.setFade).toHaveBeenLastCalledWith(0, 0);
  expect(world.camera.position.equals(rest)).toBe(true);
  expect(world.camera.quaternion.angleTo(new THREE.Quaternion())).toBeCloseTo(0);
  expect(parked.group.layers.isEnabled(0)).toBe(true);
  if (kind === 'underground') {
    expect(vi.mocked(createTunnelRig).mock.results[0].value.dispose).toHaveBeenCalledOnce();
    expect(world.scene.children).toHaveLength(0);
    expect(world.setBackdrop).toHaveBeenLastCalledWith(null);
    expect(world.camera.far).toBe(2000);
  }
});

it('playRide_skippedOnTheWay_goesDarkBeforeTheNextStreetIsBuilt', async () => {
  const { done, swap, overlay, controller } = ride('cinematic');
  await vi.advanceTimersByTimeAsync(1100);
  controller.abort();
  await vi.advanceTimersByTimeAsync(16);
  expect(overlay.setFade).toHaveBeenLastCalledWith(1);
  expect(swap).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(32);
  await done;
  expect(swap).toHaveBeenCalledOnce();
});

it('playRide_cinematic_playsAllPhasesAndFramesTheLandmark', async () => {
  const { done, swap, overlay, world, rest } = ride('cinematic');
  await vi.advanceTimersByTimeAsync(6000);
  await done;
  expect(overlay.setPhase.mock.calls.flat()).toEqual(['boarding', 'riding', 'arriving', 'alighting']);
  expect(swap).toHaveBeenCalledOnce();
  expect(world.prepare).toHaveBeenCalledOnce();
  expect(world.camera.position.equals(rest)).toBe(true);
});

it('playRide_cinematic_letsThePlayerOutBesideTheVehicleAndShowsItOnlyFromOutside', async () => {
  const standing: Standing = { position: new THREE.Vector3(7, 1.8, 6.5), yaw: 0.7, pitch: 0.1 };
  const stepOut = vi.fn(() => standing);
  const { done, world, overlay, parked } = ride('cinematic', 'taxi', undefined, undefined, stepOut);
  const { camera } = world;
  while (overlay.setPhase.mock.lastCall?.[0] !== 'alighting') await vi.advanceTimersByTimeAsync(20);
  expect(stepOut).toHaveBeenCalledOnce();
  const hull = new THREE.Box3().setFromObject(parked.hitMesh);
  while (!camera.position.equals(standing.position)) {
    if (hull.containsPoint(camera.position)) expect(parked.group.layers.isEnabled(0)).toBe(false);
    await vi.advanceTimersByTimeAsync(20);
  }
  await done;
  expect(parked.group.layers.isEnabled(0)).toBe(true);
  expect(camera.rotation.reorder('YXZ').y).toBeCloseTo(0.7);
});

it('playRide_behindAParkedBus_followsItInsteadOfDrivingThrough', async () => {
  const [ahead, beside] = [0, -4.8].map((x): VehicleHandle => {
    const group = new THREE.Group();
    group.position.set(x, 0, -9);
    return {
      kind: 'bus',
      group,
      hitMesh: new THREE.Mesh(),
      hovered: false,
      setHover: vi.fn(),
      rideOffsetY: 0,
      rideForwardLocal: new THREE.Vector3(0, 0, -1),
      targetNodeId: 4,
      chassis: { width: 2.4, length: 8, wheels: [] },
    };
  });
  const { done, swap, world } = ride('cinematic', 'taxi', undefined, [ahead, beside]);
  while (swap.mock.calls.length === 0) {
    expect(world.camera.position.z - ahead.group.position.z).toBeGreaterThan(5);
    await vi.advanceTimersByTimeAsync(50);
  }
  expect(ahead.group.position.z).toBeLessThan(-40);
  expect(beside.group.position.z).toBe(-9);
  await vi.advanceTimersByTimeAsync(5000);
  await done;
});

it('playRide_behindAStandOfBikes_lowersItIntoTheRoadWhilePassing', async () => {
  const group = new THREE.Group();
  group.position.set(0, 0, -9);
  const hitMesh = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.2, 4).translate(0, 0.6, 0));
  group.add(hitMesh);
  const stand: VehicleHandle = {
    kind: 'taxi',
    group,
    hitMesh,
    hovered: false,
    setHover: vi.fn(),
    rideOffsetY: 0,
    rideForwardLocal: new THREE.Vector3(0, 0, -1),
    targetNodeId: 4,
  };
  const { done, swap, world } = ride('cinematic', 'bus', undefined, [stand]);
  let lowest = 0;
  while (swap.mock.calls.length === 0) {
    lowest = Math.min(lowest, group.position.y);
    if (Math.abs(world.camera.position.z - group.position.z) < 3) expect(group.position.y).toBeLessThan(-1.2);
    await vi.advanceTimersByTimeAsync(50);
  }
  expect(lowest).toBeLessThan(-1.2);
  expect(group.position.z).toBe(-9);
  await vi.advanceTimersByTimeAsync(5000);
  await done;
});

describe('ride with a cabin', () => {
  beforeEach(installFakeCanvas);

  const inside = ({ world }: ReturnType<typeof ride>) => world.scene.getObjectByName('cabin');
  const setting: RideSetting = { theme: 'classic', hushed: false };

  it.each(['taxi', 'bus', 'river'] as const)('playRide_%sWithACabin_bringsItForTheRideOnly', async (kind) => {
    const trip = ride('cinematic', kind, setting);
    await vi.advanceTimersByTimeAsync(1500);
    expect(inside(trip)).toBeDefined();
    await vi.advanceTimersByTimeAsync(5000);
    await trip.done;
    expect(inside(trip)).toBeUndefined();
    expect(trip.world.camera.position.equals(trip.rest)).toBe(true);
    expect(trip.overlay.setPhase.mock.calls.flat()).toEqual(['boarding', 'riding', 'arriving', 'alighting']);
  });

  it.each(['taxi', 'underground'] as const)('playRide_%sSkippedWithACabin_leavesNothingBehind', async (kind) => {
    const trip = ride('cinematic', kind, setting);
    await vi.advanceTimersByTimeAsync(1500);
    trip.controller.abort();
    await vi.advanceTimersByTimeAsync(50);
    await trip.done;
    expect(trip.world.scene.children).toHaveLength(0);
    expect(trip.swap).toHaveBeenCalledOnce();
  });

  async function rideIntoAStation(seated?: RideSetting) {
    const trip = ride('cinematic', 'underground', seated);
    while (trip.overlay.setPhase.mock.lastCall?.[0] !== 'arriving') await vi.advanceTimersByTimeAsync(16);
    await vi.advanceTimersByTimeAsync(16);
    return trip;
  }

  const upwards = ({ world }: ReturnType<typeof ride>) => world.camera.getWorldDirection(new THREE.Vector3()).y;

  it('playRide_undergroundIntoABookingHall_keepsAboveItsFloorAndTheCarriageInsideIt', async () => {
    const trip = await rideIntoAStation(setting);
    const carriage = inside(trip);
    if (!carriage) throw new Error('There is no carriage');
    expect(trip.world.camera.position.y).toBeCloseTo(1.6);
    expect(upwards(trip)).toBeCloseTo(0);
    let frames = 0;
    for (; carriage.visible; frames++) {
      expect(new THREE.Box3().setFromObject(carriage).max.x).toBeLessThan(STOP.x);
      await vi.advanceTimersByTimeAsync(16);
    }
    expect(frames).toBeGreaterThan(10);
    trip.controller.abort();
    await trip.done;
  });

  it.each([
    ['Train', undefined],
    ['Fireplace', { ...setting, theme: 'harry-potter' }],
  ] as const)('playRide_undergroundWithA%sDrawnByThePage_keepsAboveTheFloorToo', async (_, seated) => {
    const trip = await rideIntoAStation(seated);
    expect(trip.world.camera.position.y).toBeCloseTo(1.6);
    expect(upwards(trip)).toBeCloseTo(0);
    trip.controller.abort();
    await trip.done;
  });

  it('playRide_quickWithACabin_buildsNone', async () => {
    const trip = ride('quick', 'taxi', setting);
    await vi.advanceTimersByTimeAsync(150);
    expect(inside(trip)).toBeUndefined();
    await vi.advanceTimersByTimeAsync(300);
    await trip.done;
  });
});

it('playRide_fromInsideTheBookingHall_neverStepsBackToItsDoor', async () => {
  const world = {
    camera: new THREE.PerspectiveCamera(),
    scene: new THREE.Scene(),
    prepare: vi.fn(async () => undefined),
    setBackdrop: vi.fn(),
  };
  world.camera.position.set(0, 1.7, -3);
  const overlay = { signal: new AbortController().signal, setFade: vi.fn(), setPhase: vi.fn() };
  const vehicle: VehicleHandle = {
    kind: 'underground',
    group: new THREE.Group(),
    hitMesh: new THREE.Mesh(new THREE.BoxGeometry(6, 8, 10)),
    hovered: false,
    setHover: vi.fn(),
    rideOffsetY: 0,
    rideForwardLocal: new THREE.Vector3(0, 0, -1),
    targetNodeId: 9,
    entrance: { way: () => [], inside: () => [] },
  };
  const done = playRide(world, vehicle, overlay, 'cinematic', () => undefined);
  let furthest = -3;
  while (overlay.setPhase.mock.lastCall?.[0] !== 'riding') {
    expect(world.camera.position.z).toBeLessThanOrEqual(furthest + 0.01);
    furthest = Math.min(furthest, world.camera.position.z);
    await vi.advanceTimersByTimeAsync(40);
  }
  await vi.runAllTimersAsync();
  await done;
});
