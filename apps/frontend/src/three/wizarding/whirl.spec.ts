// @vitest-environment jsdom
import * as THREE from 'three';
import { everyVehicle } from '../../test/every-vehicle';
import { installFakeCanvas } from '../../test/fake-canvas';
import { installMatchMedia } from '../../test/match-media';
import type { Footing } from '../footing';
import type { NextStop } from '../ride-stage';
import { createVehicle } from '../vehicle-factory';
import type { VehicleHandle } from '../vehicle-kit';
import { photograph } from './whirl-picture';

vi.mock('./whirl-picture', () => ({
  photograph: vi.fn(() => ({ texture: new THREE.CubeTexture(), take: vi.fn(() => true), dispose: vi.fn() })),
}));

const FRAME = 16;
const KINDS = ['taxi', 'underground', 'river'] as const;
type Kind = (typeof KINDS)[number];
const OPEN_GROUND: Footing = {
  ready: true,
  survey: () => true,
  floorAt: () => 0,
  crowding: () => 0,
} as unknown as Footing;
const standsAt = ({ entrance }: VehicleHandle) =>
  entrance?.inside(new THREE.Vector3(0, 1.7, 0)).at(-1) ?? new THREE.Vector3();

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
  vi.clearAllMocks();
});

interface Options {
  buildingMs?: number;
  wayBack?: boolean;
  renderer?: boolean;
}

function trip(kind: Kind, { buildingMs = 700, wayBack = true, renderer = true }: Options = {}) {
  const scene = new THREE.Scene();
  const vehicle = createVehicle(kind, 7, 'harry-potter');
  vehicle.group.position.set(2.4, 0, -11);
  vehicle.group.rotation.y = 0.7;
  scene.add(vehicle.group);
  const back = createVehicle(kind, 9, 'harry-potter');
  back.group.position.set(-6, 0, 14);
  back.group.rotation.y = -2;
  const street = new THREE.Group();
  street.visible = false;
  street.add(back.group);
  scene.updateMatrixWorld(true);

  const camera = new THREE.PerspectiveCamera();
  vehicle.group.localToWorld(camera.position.copy(standsAt(vehicle)));
  camera.lookAt(camera.position.clone().add(new THREE.Vector3(1, -0.1, 0.4)));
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
  function cover() {
    let there = { level: 0, solid: false };
    rider.carrier?.traverse((part) => {
      if (!(part instanceof THREE.Mesh) || part.name !== 'whirl' || !part.visible) return;
      there = { level: part.material.uniforms.level.value, solid: part.material.depthWrite };
    });
    return there;
  }
  const covered: ReturnType<typeof cover>[] = [];
  const reveal = vi.fn(() => {
    covered.push(cover());
    street.visible = true;
    vehicle.group.removeFromParent();
  });
  const changeStreets = vi.fn(async (): Promise<NextStop> => {
    covered.push(cover());
    scene.add(street);
    await new Promise((resolve) => setTimeout(resolve, buildingMs));
    return { back: wayBack ? back : undefined, vehicles: [back], footing: OPEN_GROUND, reveal };
  });
  const world = {
    scene,
    camera,
    setRoofs: vi.fn(),
    setBackdrop: vi.fn(),
    prepareHidden: vi.fn(async () => undefined),
    ...(renderer && { renderer: { getRenderTarget: () => ({ samples: 4 }) } as unknown as THREE.WebGLRenderer }),
  };
  const stage = {
    world,
    vehicle,
    parked: [vehicle],
    footing: OPEN_GROUND,
    snowing: false,
    signal: controller.signal,
    setPhase: (phase: string) => phases.push(phase),
    turnBy: () => undefined,
    walkIn(carrier: THREE.Object3D, footing: Footing) {
      Object.assign(rider, { carrier, footing });
      carrier.updateWorldMatrix(true, false);
      shoulders.copy(carrier.matrixWorld).invert().multiply(camera.matrixWorld);
    },
    changeStreets,
  };
  let over = false;
  const done = vehicle.travel?.(stage).then(() => {
    over = true;
  });
  async function pass(enough: () => boolean | undefined = () => false, limit = 900) {
    for (let i = 0; i < limit && !over; i++) {
      await vi.advanceTimersByTimeAsync(FRAME);
      ride();
      if (enough()) return;
    }
  }
  return {
    vehicle,
    back,
    camera,
    phases,
    controller,
    rider,
    cover,
    covered,
    reveal,
    changeStreets,
    done,
    pass,
    over: () => over,
  };
}

const boots = (group: THREE.Object3D) => ({
  parked: group.children.find((part) => part instanceof THREE.LOD)?.visible,
  held: group.getObjectByName('held')?.visible,
});

describe.each(KINDS)('%s', (kind) => {
  it('travel_toTheNextStop_changesStreetsOnceAndOnlyOutOfSight', async () => {
    const way = trip(kind);
    await way.pass();
    expect(way.over()).toBe(true);
    expect(way.changeStreets).toHaveBeenCalledTimes(1);
    expect(way.reveal).toHaveBeenCalledTimes(1);
    expect(way.covered).toEqual([
      { level: 1, solid: true },
      { level: 1, solid: true },
    ]);
    expect(way.phases).toEqual(['riding', 'arriving', 'alighting']);
  });

  it('travel_whileTheStreetIsBuiltSlowly_keepsItHiddenUntilItIsThere', async () => {
    const way = trip(kind, { buildingMs: 4000 });
    let waited = 0;
    await way.pass(() => {
      if (way.changeStreets.mock.calls.length === 0) return false;
      if (way.reveal.mock.calls.length > 0) return true;
      waited += FRAME;
      expect(way.cover()).toEqual({ level: 1, solid: true });
      return false;
    });
    expect(waited).toBeGreaterThan(3900);
    expect(way.phases).toEqual(['riding']);
  });

  it('travel_onArrival_putsOneWhereOneStandsLookingOut', async () => {
    const way = trip(kind);
    await way.pass();
    const { group } = way.back;
    const spot = group.localToWorld(standsAt(way.back));
    expect(way.camera.position.distanceTo(spot)).toBeLessThan(0.02);
    const look = way.camera.getWorldDirection(new THREE.Vector3());
    const within = look.applyQuaternion(group.quaternion.clone().invert());
    const out = { taxi: [0, -1], underground: [0, 1], river: [0.45, -0.89] }[kind];
    expect(within.x * out[0] + within.z * out[1]).toBeGreaterThan(0.98);
  });

  it('travel_onTheWay_leavesNoRoomToWalkOff', async () => {
    const way = trip(kind);
    await way.pass(() => way.phases.length > 0);
    expect(way.rider.footing?.floorAt(0, 0, 0)).toBe(0);
    expect(way.rider.footing?.floorAt(0.5, 0, 0)).toBeNull();
  });

  it('travel_whenItIsOver_leavesNothingBehind', async () => {
    const way = trip(kind);
    await way.pass();
    expect(way.rider.carrier?.children).toEqual([]);
    expect(way.rider.carrier?.parent).toBe(way.back.group);
    expect(photograph).toHaveBeenCalledTimes(2);
    for (const { value } of vi.mocked(photograph).mock.results) expect(value.dispose).toHaveBeenCalledTimes(1);
  });

  it.each([0, 300, 700, 1200, 1900, 2800, 3500])('travel_skippedAfter%dMs_stopsAtOnceAndTidiesUp', async (ms) => {
    const way = trip(kind);
    let passed = 0;
    await way.pass(() => {
      passed += FRAME;
      return passed > ms;
    });
    way.controller.abort();
    await vi.advanceTimersByTimeAsync(1000);
    await way.done;
    expect(way.rider.carrier?.children ?? []).toEqual([]);
    for (const { value } of vi.mocked(photograph).mock.results) expect(value.dispose).toHaveBeenCalledTimes(1);
    if (kind === 'river') {
      for (const { group } of [way.vehicle, way.back]) expect(boots(group)).toEqual({ parked: true, held: false });
    }
  });

  it('travel_forSomebodyWhoWantsStillness_onlyFadesAndMovesNothing', async () => {
    installMatchMedia(true);
    const way = trip(kind);
    const levels: number[] = [];
    let ground: number | undefined;
    await way.pass(() => {
      levels.push(way.cover().level);
      ground ??= way.rider.carrier?.position.y;
      if (way.reveal.mock.calls.length === 0) expect(way.rider.carrier?.position.y).toBe(ground);
      return false;
    });
    const thickest = levels.indexOf(1);
    expect(thickest).toBeGreaterThan(30);
    for (let i = 1; i < thickest; i++) expect(levels[i]).toBeGreaterThanOrEqual(levels[i - 1]);
    for (let i = levels.lastIndexOf(1) + 1; i < levels.length; i++)
      expect(levels[i]).toBeLessThanOrEqual(levels[i - 1]);
    expect(photograph).not.toHaveBeenCalled();
    expect(way.phases).toEqual(['riding', 'arriving', 'alighting']);
  });

  it('travel_withNothingToTakePicturesWith_fadesInstead', async () => {
    const way = trip(kind, { renderer: false });
    const levels: number[] = [];
    await way.pass(() => {
      levels.push(way.cover().level);
      return false;
    });
    expect(levels.filter((level) => level > 0.1 && level < 0.9).length).toBeGreaterThan(30);
    expect(way.phases).toEqual(['riding', 'arriving', 'alighting']);
    expect(photograph).not.toHaveBeenCalled();
  });

  it('travel_noVehicleLeadsBack_showsTheStreetAndLeavesTheRestToThePage', async () => {
    const way = trip(kind, { wayBack: false });
    await way.pass();
    expect(way.over()).toBe(true);
    expect(way.reveal).toHaveBeenCalledTimes(1);
    expect(way.phases).toEqual(['riding']);
  });
});

it('boot_onTheWay_stridesAheadOfOneAndIsNotOnItsPlinth', async () => {
  const way = trip('river');
  const start = way.vehicle.group.children.find((part) => part instanceof THREE.LOD);
  await way.pass(() => way.changeStreets.mock.calls.length > 0);
  const held = way.rider.carrier?.getObjectByName('held');
  expect(start?.visible).toBe(false);
  expect(held?.visible).toBe(true);
  const boot = held?.getWorldPosition(new THREE.Vector3()) ?? new THREE.Vector3();
  expect(boot.distanceTo(way.camera.position)).toBeLessThan(1.2);
  expect(
    boot.sub(way.camera.position).normalize().dot(way.camera.getWorldDirection(new THREE.Vector3()))
  ).toBeGreaterThan(0.8);
  await way.pass();
  for (const { group } of [way.vehicle, way.back]) expect(boots(group)).toEqual({ parked: true, held: false });
});

it('boot_goingBackToItsStone_walksRoundOneAndNotThroughTheEyes', async () => {
  const way = trip('river');
  const boot = new THREE.Vector3();
  const away: number[] = [];
  await way.pass(() => {
    const held = way.rider.carrier?.getObjectByName('held');
    if (way.phases.at(-1) !== 'arriving' || !held?.visible) return false;
    held.getWorldPosition(boot).sub(way.camera.position);
    away.push(Math.hypot(boot.x, boot.z));
    return false;
  });
  expect(away.at(-1)).toBeGreaterThan(1);
  expect(Math.min(...away)).toBeGreaterThan(0.8);
});
