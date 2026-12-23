// @vitest-environment jsdom
import * as THREE from 'three';
import type { JourneyMode } from '../core/journey-timing';
import { installMatchMedia } from '../test/match-media';
import { playRide } from './ride';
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

function ride(mode: JourneyMode, kind: VehicleHandle['kind'] = 'taxi') {
  const world = {
    camera: new THREE.PerspectiveCamera(),
    scene: new THREE.Scene(),
    prepare: vi.fn(async () => undefined),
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
  const parked = new THREE.Group();
  const rest = new THREE.Vector3(1, 1.6, 2);
  const swap = vi.fn(() => {
    world.camera.position.copy(rest);
    world.camera.quaternion.identity();
    return {
      kind,
      position: new THREE.Vector3(7, 0, 3),
      forward: new THREE.Vector3(1, 0, 0),
      hide: parked,
      establishingShot: true,
    };
  });
  const done = playRide(world, vehicle, overlay, mode, swap);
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
  const { done, swap, overlay, world } = ride('quick', 'underground');
  await vi.advanceTimersByTimeAsync(110);
  expect(swap).not.toHaveBeenCalled();
  expect(overlay.setFade.mock.lastCall?.[0]).toBeGreaterThan(0);
  await vi.advanceTimersByTimeAsync(150);
  await done;
  expect(swap).toHaveBeenCalledOnce();
  expect(overlay.setFade).toHaveBeenLastCalledWith(0, 320);
  expect(overlay.setPhase).not.toHaveBeenCalled();
  expect(createTunnelRig).not.toHaveBeenCalled();
  expect(world.prepare).not.toHaveBeenCalled();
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
  await done;
  expect(swap).toHaveBeenCalledOnce();
  expect(overlay.setFade).toHaveBeenLastCalledWith(0, 0);
  expect(world.camera.position.equals(rest)).toBe(true);
  expect(world.camera.quaternion.angleTo(new THREE.Quaternion())).toBeCloseTo(0);
  expect(parked.layers.isEnabled(0)).toBe(true);
  if (kind === 'underground') {
    expect(vi.mocked(createTunnelRig).mock.results[0].value.dispose).toHaveBeenCalledOnce();
    expect(world.scene.children).toHaveLength(0);
    expect(world.scene.fog).toBeNull();
    expect(world.camera.far).toBe(2000);
  }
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
