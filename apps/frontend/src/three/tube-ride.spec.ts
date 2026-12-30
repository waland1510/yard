// @vitest-environment jsdom
import * as THREE from 'three';
import { installFakeCanvas } from '../test/fake-canvas';
import { installMatchMedia } from '../test/match-media';
import { Gaze } from './controls';
import type { Footing } from './footing';
import type { Carriage } from './interior';
import type { NextStop, RideStage } from './ride-stage';
import { HALL } from './station-hall';
import { createUnderground } from './station-house';
import { createStroll } from './stroll';
import { besideTheRail, onwardsFrom, wayOut } from './tube-course';
import { joinTheTube } from './tube-ride';
import { WayDown } from './tube-way-down';
import { TUBE_TUNNEL } from './tunnel';
import { block, type VehicleHandle } from './vehicle-kit';

const FRAME = 16;
const HERE = 46;
const THERE = 1;
const UPRIGHT = 1.7;
const OPEN_ROAD = {
  ready: true,
  survey: () => undefined,
  floorAt: () => 0,
  crowding: () => 0,
  headroom: () => 50,
};
const WHOLE_TRIP = ['boarding', 'riding', 'arriving', 'alighting'];

beforeEach(() => {
  vi.useFakeTimers();
  installFakeCanvas();
  installMatchMedia(false);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const CARRIAGE: Carriage = {
  interior: { key: 'spec-car', reach: 30, parts: [] },
  room: {
    bounds: block(-1.2, -0.1, -5, 1.2, 2.4, 5),
    solids: [block(-1.2, -0.3, -5, 1.2, 0, 5), ...[-5, 0.7].map((z) => block(1.1, 0, z, 1.2, 2.4, z + 4.3))],
    gates: [block(1.1, 0, -0.7, 1.2, 2, 0.7)],
  },
};

function elsewhere(targetNodeId: number, level: boolean): VehicleHandle {
  const london = createUnderground(targetNodeId, {}, false);
  const inside = [new THREE.Vector3(0, UPRIGHT + 0.2, 0.5), new THREE.Vector3(0, UPRIGHT + 0.2, -1)];
  const station: VehicleHandle = {
    ...london,
    group: new THREE.Group(),
    tunnelStyle: { ...TUBE_TUNNEL, carriage: CARRIAGE, station: { theme: 'toronto', level } },
    entrance: { way: () => [new THREE.Vector3(0, UPRIGHT, 2)], inside: () => inside },
  };
  joinTheTube(station, false);
  return station;
}

interface Case {
  station?: (target: number) => VehicleHandle;
  wayBack?: boolean;
  buildingMs?: number;
  /** Whether they walk out of the train by themselves instead of waiting to be led. */
  walksOut?: boolean;
}

function trip({
  station = (to) => createUnderground(to, {}, false),
  wayBack = true,
  buildingMs = 300,
  walksOut = false,
}: Case = {}) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(66, 1.6, 0.05, 400);
  const mine = station(THERE);
  mine.group.position.set(7.8, 0, -11.2);
  mine.group.rotation.y = -Math.PI / 2;
  const back = station(HERE);
  back.group.position.set(-20, 0, 9);
  back.group.rotation.y = 1.1;
  const street = new THREE.Group();
  street.visible = false;
  street.add(back.group);
  scene.add(mine.group);
  scene.updateMatrixWorld(true);

  const gaze = new Gaze(camera);
  const [{ x, y, z }] = [...(mine.entrance?.inside(new THREE.Vector3(0, UPRIGHT, 5)) ?? [])].slice(-1);
  gaze.standAt({ position: mine.group.localToWorld(new THREE.Vector3(x, y, z)), yaw: -Math.PI / 2, pitch: 0 });

  const seat: { carrier?: THREE.Object3D; footing: Footing | null } = { footing: null };
  const stroll = createStroll({
    eye: gaze.eye,
    getFooting: () => seat.footing,
    getState: () => 'aboard',
    turnBy: (angle) => gaze.turnBy(angle),
    isSteady: () => true,
  });
  onTestFinished(() => {
    stroll.detach();
  });
  function stride() {
    if (!walksOut || !seat.carrier || phases.at(-1) !== 'alighting') return;
    const at = seat.carrier.position.clone().add(gaze.eye);
    const to = onwardsFrom([at.x, at.z], wayOut(0)) ?? [at.x, at.z];
    const [x, z] = besideTheRail([at.x, at.z], to);
    stroll.steer(1, 0);
    stroll.tick(FRAME / 1000, Math.atan2(at.x - x, at.z - z));
  }

  const phases: string[] = [];
  const times: number[] = [];
  const controller = new AbortController();
  const setBackdrop = vi.fn();
  const reveal = vi.fn(() => {
    street.visible = true;
    mine.group.removeFromParent();
  });
  const changeStreets = vi.fn(async (): Promise<NextStop> => {
    scene.add(street);
    await new Promise((resolve) => setTimeout(resolve, buildingMs));
    return { back: wayBack ? back : undefined, vehicles: [back], footing: OPEN_ROAD, reveal };
  });
  const stage: RideStage = {
    world: {
      scene,
      camera,
      setRoofs: vi.fn(),
      setBackdrop,
      prepareHidden: vi.fn(async () => undefined),
    },
    from: HERE,
    vehicle: mine,
    parked: [mine],
    footing: OPEN_ROAD,
    snowing: false,
    signal: controller.signal,
    setPhase: (phase) => {
      phases.push(phase);
      times.push(performance.now());
    },
    turnBy: (yaw, pitch) => gaze.turnBy(yaw, pitch),
    walkIn: (carrier, footing) => {
      Object.assign(seat, { carrier, footing });
      gaze.goAboard(carrier);
      stroll.restart();
    },
    changeStreets,
  };

  let over = false;
  const start = performance.now();
  const done = mine.travel?.(stage).then(() => {
    over = true;
    times.push(performance.now());
  });
  async function pass(enough: () => boolean = () => false, limit = 2500) {
    for (let i = 0; i < limit && !over; i++) {
      await vi.advanceTimersByTimeAsync(FRAME);
      stride();
      gaze.settle(stroll.sway);
      if (enough()) return;
    }
  }
  const inBack = () => back.group.worldToLocal(camera.position.clone());
  const looksOut = () =>
    camera
      .getWorldDirection(new THREE.Vector3())
      .dot(new THREE.Vector3(0, 0, 1).transformDirection(back.group.matrixWorld));
  return {
    scene,
    camera,
    mine,
    back,
    street,
    gaze,
    phases,
    times,
    start,
    controller,
    reveal,
    changeStreets,
    setBackdrop,
    done,
    pass,
    inBack,
    looksOut,
    isOver: () => over,
  };
}

const rigsIn = (scene: THREE.Scene) => {
  let rigs = 0;
  scene.traverse(({ name }) => {
    if (name === 'tube-rig') rigs++;
  });
  return rigs;
};

describe('travelByTube', () => {
  it('travelByTube_whoeverDoesNothing_arrivesInTheHallOfTheNextStation', async () => {
    const { pass, isOver, phases, changeStreets, reveal, inBack, looksOut, street, ...rest } = trip();
    await pass();
    expect(isOver()).toBe(true);
    expect(phases).toEqual(WHOLE_TRIP);
    expect(changeStreets).toHaveBeenCalledTimes(1);
    expect(reveal).toHaveBeenCalledTimes(1);
    expect(street.visible).toBe(true);
    const { x, y, z } = inBack();
    expect(Math.abs(x)).toBeLessThan(HALL.half - 0.3);
    expect(y).toBeCloseTo(HALL.floor + UPRIGHT, 1);
    expect(z).toBeGreaterThan(HALL.back);
    expect(z).toBeLessThan(HALL.front);
    expect(looksOut()).toBeGreaterThan(0.95);
    expect(rest.scene.getObjectByName('passenger')?.parent).toBe(rest.back.group);
  });

  it('travelByTube_onTheWay_keepsToTheTimesOfItsSounds', async () => {
    const { pass, times, start } = trip();
    await pass();
    const [boarding, riding, arriving, alighting, end] = times.map((time) => (time - start) / 1000);
    expect(boarding).toBeLessThan(0.1);
    expect(alighting - arriving).toBeCloseTo(1.5, 1);
    expect(riding).toBeLessThan(6);
    expect(end).toBeLessThan(23);
  });

  it('travelByTube_changingTheStreets_waitsUntilNothingOfThemCanBeSeen', async () => {
    const { pass, changeStreets, setBackdrop, camera } = trip();
    await pass(() => changeStreets.mock.calls.length > 0);
    expect(setBackdrop).toHaveBeenLastCalledWith(expect.objectContaining({ range: expect.anything() }));
    expect(camera.position.y).toBeLessThan(-40);
  });

  it('travelByTube_whileTheStreetTakesLong_runsOnUntilItIsThere', async () => {
    const { pass, isOver, phases, times, changeStreets } = trip({ buildingMs: 7000 });
    await pass(() => phases.length > 1);
    await pass(() => phases.length > 2);
    expect(times[2] - times[1]).toBeGreaterThan(9000);
    await pass();
    expect(isOver()).toBe(true);
    expect(changeStreets).toHaveBeenCalledTimes(1);
  });

  it('travelByTube_afterwards_leavesTheWorldAsItWas', async () => {
    const { pass, scene, camera, setBackdrop, back } = trip();
    await pass();
    expect(camera.far).toBe(400);
    expect(setBackdrop).toHaveBeenLastCalledWith(null);
    expect(scene.children.filter(({ name }) => name !== '')).toHaveLength(0);
    expect(rigsIn(scene)).toBe(1);
    expect(back.group.getObjectByName('tube-rig')).toBeDefined();
  });

  it.each(WHOLE_TRIP)('travelByTube_skippedWhile%s_stopsAtOnceAndLeavesNothing', async (phase) => {
    const { pass, isOver, phases, controller, scene, camera, setBackdrop, done } = trip();
    await pass(() => phases.includes(phase));
    await pass(() => false, 25);
    controller.abort();
    await vi.advanceTimersByTimeAsync(400);
    await done;
    expect(isOver()).toBe(true);
    expect(rigsIn(scene)).toBe(0);
    expect(camera.far).toBe(400);
    if (setBackdrop.mock.calls.length > 0) expect(setBackdrop).toHaveBeenLastCalledWith(null);
  });

  it('travelByTube_withoutAWayBack_stillEnds', async () => {
    const { pass, isOver, phases, reveal, scene } = trip({ wayBack: false });
    await pass();
    expect(isOver()).toBe(true);
    expect(phases).toEqual(WHOLE_TRIP);
    expect(reveal).toHaveBeenCalledTimes(1);
    expect(rigsIn(scene)).toBe(0);
  });

  it('travelByTube_forThoseWhoWantNoMotion_startsOnThePlatformAndArrives', async () => {
    installMatchMedia(true);
    const { pass, isOver, phases, inBack, looksOut, gaze } = trip();
    let turned = 0;
    let yaw = gaze.yaw;
    await pass(() => {
      const [step, late] = [Math.abs(gaze.yaw - yaw), phases.length > 1];
      yaw = gaze.yaw;
      if (late && step < 1) turned = Math.max(turned, step);
      return false;
    });
    expect(isOver()).toBe(true);
    expect(phases).toEqual(WHOLE_TRIP);
    expect(turned).toBeLessThan(0.02);
    expect(inBack().z).toBeLessThan(HALL.front);
    expect(looksOut()).toBeGreaterThan(0.95);
  });

  it('travelByTube_inFullDetail_arrivesToo', async () => {
    const { pass, isOver, inBack } = trip({ station: (to) => createUnderground(to, {}, true) });
    await pass();
    expect(isOver()).toBe(true);
    expect(inBack().z).toBeGreaterThan(HALL.back);
  });
});

describe.each([false, true])('joinTheTube, level %s', (level) => {
  it('joinTheTube_whoeverDoesNothing_comesOutOfTheNextStation', async () => {
    const { pass, isOver, phases, inBack, looksOut, reveal, changeStreets, scene } = trip({
      station: (to) => elsewhere(to, level),
    });
    await pass();
    expect(isOver()).toBe(true);
    expect(phases).toEqual(WHOLE_TRIP);
    expect(changeStreets).toHaveBeenCalledTimes(1);
    expect(reveal).toHaveBeenCalledTimes(1);
    expect(inBack().distanceTo(new THREE.Vector3(0, UPRIGHT + 0.2, -1))).toBeLessThan(0.05);
    expect(looksOut()).toBeGreaterThan(0.95);
    expect(rigsIn(scene)).toBe(1);
  });
});

it('joinTheTube_whoeverWalksUpTheEscalators_standsOnTheFloorOfTheNextStation', async () => {
  const { pass, isOver, inBack, gaze, reveal } = trip({ station: (to) => elsewhere(to, false), walksOut: true });
  const spot = new THREE.Vector3(0, UPRIGHT + 0.2, -1);
  let climbed = 0;
  let astray = 0;
  await pass(() => {
    climbed = Math.max(climbed, gaze.eye.y - UPRIGHT);
    if (reveal.mock.calls.length > 0) astray = Math.max(astray, inBack().distanceTo(spot));
    return false;
  });
  expect(isOver()).toBe(true);
  expect(climbed).toBeGreaterThan(1);
  expect(astray).toBeLessThan(0.05);
});

describe('WayDown', () => {
  const lookFrom = (way: WayDown, at: THREE.Vector3, pictures = 1) => {
    const camera = new THREE.PerspectiveCamera();
    camera.position.copy(at);
    camera.updateMatrixWorld();
    for (let i = 0; i < pictures; i++) {
      way.update(camera);
      vi.advanceTimersByTime(FRAME);
    }
  };
  const rigOf = (way: WayDown) => way.getObjectByName('tube-rig');

  it.each([
    ['fromAcrossTheRoad', [0, UPRIGHT, 30], null],
    ['inFrontOfTheDoor', [0, UPRIGHT, 4], 'street'],
    ['besideTheHouse', [9, UPRIGHT, 3], null],
    ['inTheHall', [0.5, UPRIGHT, -1.5], 'hall'],
    ['behindTheWall', [0, UPRIGHT, -4], null],
  ] as const)('wayDown_%s_showsWhatOneSeesFromThere', (_, at, view) => {
    expect(new WayDown(false, []).viewFrom(new THREE.Vector3(...at))).toBe(view);
  });

  it('wayDown_whenSomebodyComesNear_replacesThePaintedOne', () => {
    const painted = new THREE.Mesh();
    const way = new WayDown(false, [painted]);
    lookFrom(way, new THREE.Vector3(0, UPRIGHT, 40), 3);
    expect(rigOf(way)).toBeUndefined();
    expect(painted.visible).toBe(true);
    lookFrom(way, new THREE.Vector3(0, UPRIGHT, 5), 400);
    expect(rigOf(way)?.visible).toBe(true);
    expect(painted.visible).toBe(false);
    lookFrom(way, new THREE.Vector3(0, UPRIGHT, 40));
    expect(rigOf(way)?.visible).toBe(false);
    expect(painted.visible).toBe(true);
  });

  it('wayDown_withoutAnArch_getsReadyUnseen', () => {
    const way = new WayDown(false, null, { ...TUBE_TUNNEL, carriage: CARRIAGE });
    expect(way.hall).toBe(false);
    lookFrom(way, new THREE.Vector3(0, UPRIGHT, 5), 400);
    const rig = rigOf(way);
    expect(rig).toBeDefined();
    expect(way.viewFrom(new THREE.Vector3(0, UPRIGHT, 5))).toBe('ahead');
  });
});
