import * as THREE from 'three';
import { installMatchMedia } from '../test/match-media';
import { drive } from './drive';
import type { NextStop, RideStage } from './ride-stage';
import { block, type Room, type VehicleHandle } from './vehicle-kit';

const FRAME = 16;
const HERE = 46;
const THERE = 58;
const OPEN_ROAD = {
  ready: true,
  survey: () => undefined,
  floorAt: () => 0,
  crowding: () => 0,
  headroom: () => 50,
};

beforeEach(() => {
  vi.useFakeTimers();
  installMatchMedia();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function bus(targetNodeId: number, x: number, z: number, yaw: number, gait: Room['gait'] = 'road') {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = yaw;
  const hitMesh = new THREE.Mesh(new THREE.BoxGeometry(2.5, 4.4, 8), new THREE.MeshBasicMaterial({ visible: false }));
  hitMesh.position.y = 2.2;
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(2, 1), new THREE.MeshBasicMaterial({ transparent: true }));
  pane.position.y = 2;
  group.add(hitMesh, pane);
  const doors: number[] = [];
  const room = {
    bounds: block(-1.2, 0.2, -4, 1.2, 4, 4),
    solids: [block(-1.2, 0, -4, 1.2, 0.3, 4)],
    gates: [block(0.9, 0.3, -4, 1, 1.4, -3)],
    doors: (open: number) => doors.push(open),
    roll: vi.fn(),
    gait,
  };
  const vehicle: VehicleHandle = {
    kind: 'bus',
    group,
    hitMesh,
    hovered: false,
    setHover: vi.fn(),
    rideOffsetY: 0,
    rideForwardLocal: new THREE.Vector3(0, 0, 1),
    targetNodeId,
    chassis: { width: 2.4, length: 8, wheels: [] },
    entrance: { way: () => [], inside: () => [], roof: block(-1.2, 0.2, -4, 1.2, 4.3, 4) },
    room,
  };
  return { vehicle, doors, pane, parked: { x, z, yaw } };
}

const standingAt = (x: number, z: number) => ({
  blocks: (atX: number, atZ: number) => Math.hypot(atX - x, atZ - z) < 0.6,
});

interface Trip {
  wayBack?: boolean;
  buildingMs?: number;
  gait?: Room['gait'];
  sits?: number;
  here?: RideStage['crowd'];
  there?: NextStop['crowd'];
  light?: (scene: THREE.Scene, vehicle: VehicleHandle) => void;
}

function trip({ wayBack = true, buildingMs = 300, gait = 'road', sits = 0, here, there, light }: Trip = {}) {
  const scene = new THREE.Scene();
  const mine = bus(THERE, 2.4, -11, Math.PI, gait);
  const ahead = bus(THERE, 2.4, -20, Math.PI);
  const aside = bus(7, -2.4, -11, Math.PI);
  scene.add(mine.vehicle.group, ahead.vehicle.group, aside.vehicle.group);
  light?.(scene, mine.vehicle);
  const seat = block(sits - 0.3, 0, -0.3, sits + 0.3, 2, 0.3);
  if (mine.vehicle.room) Object.assign(mine.vehicle.room, { seats: [seat] });
  const back = bus(HERE, -20, -2.4, -Math.PI / 2, gait);
  const nearer = bus(9, -11, -2.4, -Math.PI / 2);
  const street = new THREE.Group();
  street.visible = false;
  street.add(back.vehicle.group, nearer.vehicle.group);
  const phases: string[] = [];
  const controller = new AbortController();
  const carrier: { head: THREE.Object3D | null } = { head: null };
  const reveal = vi.fn(() => {
    street.visible = true;
    mine.vehicle.group.removeFromParent();
  });
  const changeStreets = vi.fn(async (): Promise<NextStop> => {
    ahead.vehicle.group.removeFromParent();
    aside.vehicle.group.removeFromParent();
    scene.add(street);
    await new Promise((resolve) => setTimeout(resolve, buildingMs));
    return {
      back: wayBack ? back.vehicle : undefined,
      vehicles: [back.vehicle, nearer.vehicle],
      footing: OPEN_ROAD,
      crowd: there,
      reveal,
    };
  });
  const stage: RideStage = {
    world: {
      scene,
      camera: new THREE.PerspectiveCamera(),
      setRoofs: vi.fn(),
      setBackdrop: vi.fn(),
      prepareHidden: vi.fn(async () => undefined),
    },
    vehicle: mine.vehicle,
    parked: [mine.vehicle, ahead.vehicle, aside.vehicle],
    footing: OPEN_ROAD,
    crowd: here,
    snowing: true,
    signal: controller.signal,
    setPhase: (phase) => phases.push(phase),
    turnBy: () => undefined,
    walkIn: (head) => {
      carrier.head = head;
    },
    changeStreets,
  };
  const mist = () =>
    scene.getObjectByName('mist') as THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> | undefined;
  const thickness = () => (mist()?.parent?.visible ? Number(mist()?.material.uniforms.level.value) : 0);
  const eye = (aside = 0) => {
    scene.updateMatrixWorld(true);
    return carrier.head?.localToWorld(new THREE.Vector3(aside, 0, 0)) ?? new THREE.Vector3();
  };
  let over = false;
  const done = drive(stage).then(() => {
    over = true;
  });
  async function pass(each: () => boolean | undefined, limit = 1500) {
    for (let i = 0; i < limit && !over; i++) {
      await vi.advanceTimersByTimeAsync(FRAME);
      if (each()) return;
    }
  }
  return {
    scene,
    mine,
    ahead,
    aside,
    back,
    nearer,
    stage,
    phases,
    controller,
    reveal,
    changeStreets,
    mist,
    thickness,
    eye,
    pass,
    done,
    isOver: () => over,
  };
}

const poseOf = ({ group }: VehicleHandle) => [
  ...group.position.toArray(),
  group.rotation.x,
  group.rotation.y,
  group.rotation.z,
];
const parkedPose = ({ x, z, yaw }: { x: number; z: number; yaw: number }) => [x, 0, z, 0, yaw, 0];
function expectParked({ vehicle, parked }: ReturnType<typeof bus>) {
  for (const [i, value] of parkedPose(parked).entries()) expect(poseOf(vehicle)[i]).toBeCloseTo(value, 9);
}

it('drive_toTheNextStop_takesThePlayerAlongAndEndsWhereTheBusIsParked', async () => {
  const ride = trip();
  let revealedAt = 0;
  let last = ride.eye();
  let farthest = 0;
  await ride.pass(() => {
    const now = ride.eye();
    const revealed = ride.reveal.mock.calls.length > 0;
    if (revealed && !revealedAt) {
      revealedAt = ride.thickness();
    } else {
      expect(now.distanceTo(last)).toBeLessThan((14 * FRAME) / 1000);
    }
    if (!revealed) farthest = Math.max(farthest, -11 - now.z);
    last = now;
    return undefined;
  });
  expect(ride.isOver()).toBe(true);
  expect(farthest).toBeGreaterThan(20);
  expect(revealedAt).toBeGreaterThan(0.95);
  expect(ride.changeStreets).toHaveBeenCalledTimes(1);
  expect(ride.reveal).toHaveBeenCalledTimes(1);
  expect(ride.phases).toEqual(['boarding', 'riding', 'arriving', 'alighting']);
  expectParked(ride.back);
  expectParked(ride.nearer);
  expect(ride.back.doors.at(-1)).toBe(1);
  expect(Math.min(...ride.mine.doors)).toBe(0);
  expect(ride.mist()).toBeUndefined();
});

it('drive_whileTheStreetIsBuiltSlowly_stillStandsInTheThickestMist', async () => {
  const ride = trip({ buildingMs: 5000 });
  let rolled = 0;
  await ride.pass(() => {
    if (ride.changeStreets.mock.calls.length === 0) return false;
    if (ride.reveal.mock.calls.length > 0) return true;
    rolled += 1;
    expect(ride.thickness()).toBeCloseTo(1);
    return false;
  });
  expect(rolled * FRAME).toBeGreaterThan(4900);
});

it('drive_nextStreetCannotBeBuilt_endsInsteadOfDrivingOnForever', async () => {
  const ride = trip();
  ride.changeStreets.mockRejectedValueOnce(new Error('no such street'));
  const outcome = ride.done.catch(({ message }: Error) => message);
  await ride.pass(() => ride.phases.length > 0 && ride.mist() === undefined, 900);
  await expect(outcome).resolves.toBe('no such street');
  expect(ride.mist()).toBeUndefined();
  expect(ride.reveal).not.toHaveBeenCalled();
});

it('drive_offTheStop_pushesNobodyInFrontOfIt', async () => {
  const ride = trip();
  const gap = () => ride.mine.vehicle.group.position.z - ride.ahead.vehicle.group.position.z;
  const before = gap();
  await ride.pass(() => {
    expect(gap()).toBeGreaterThanOrEqual(before - 1e-9);
    return ride.changeStreets.mock.calls.length > 0;
  });
  expect(ride.aside.vehicle.group.position.z).toBe(-11);
});

it('drive_twoInTheLane_comeInOneAfterTheOther', async () => {
  const ride = trip();
  await ride.pass(() => {
    if (ride.reveal.mock.calls.length === 0) return false;
    const gap = ride.back.vehicle.group.position.distanceTo(ride.nearer.vehicle.group.position);
    expect(gap).toBeGreaterThan(8);
    return false;
  });
});

describe('something that cannot drive', () => {
  const plant = ({ vehicle }: ReturnType<typeof bus>) => {
    vehicle.chassis = undefined;
    vehicle.room = undefined;
  };
  const level = ({ vehicle }: ReturnType<typeof bus>) => vehicle.group.position.y;

  it('drive_aStandInTheLane_isUnderTheRoadWhileTheBusGoesOverItAndBackAfterwards', async () => {
    const ride = trip();
    plant(ride.nearer);
    const { x, z } = ride.nearer.parked;
    let lowered = 0;
    await ride.pass(() => {
      if (ride.reveal.mock.calls.length === 0) return false;
      const { group } = ride.nearer.vehicle;
      expect([group.position.x, group.position.z]).toEqual([x, z]);
      const apart = Math.abs(ride.back.vehicle.group.position.x - x);
      if (apart < 8) {
        lowered += 1;
        expect(level(ride.nearer)).toBeLessThan(-4.4);
      }
      return false;
    });
    expect(lowered).toBeGreaterThan(10);
    expectParked(ride.nearer);
  });

  it('drive_aStandAheadInTheLane_isLoweredBeforeTheBusIsThere', async () => {
    const ride = trip();
    plant(ride.ahead);
    await ride.pass(() => {
      const apart = ride.mine.vehicle.group.position.z - ride.ahead.vehicle.group.position.z;
      if (Math.abs(apart) < 7.9) expect(level(ride.ahead)).toBeLessThan(-4.4);
      return ride.changeStreets.mock.calls.length > 0;
    });
    expect(ride.ahead.vehicle.group.position.z).toBe(-20);
  });
});

it('drive_onABike_goesPastWhoeverIsInTheLaneAndMovesNobody', async () => {
  const ride = trip({ gait: 'cycle' });
  let aside = 0;
  await ride.pass(() => {
    for (const other of [ride.ahead, ride.nearer]) expectParked(other);
    if (ride.reveal.mock.calls.length > 0) aside = Math.max(aside, Math.abs(ride.back.vehicle.group.position.z + 2.4));
    return undefined;
  });
  expect(aside).toBeCloseTo(1.1, 1);
  expectParked(ride.back);
});

it.each([0, -0.84])('drive_onABikeSatOn_%dAside_goesRoundWhoeverStandsInItsWay', async (sits) => {
  const [before, after] = [new THREE.Vector2(3.5 - sits, -22), new THREE.Vector2(-10, -3.5 + sits)];
  const near = async (ride: ReturnType<typeof trip>) => {
    const apart = { before: Number.POSITIVE_INFINITY, after: Number.POSITIVE_INFINITY };
    await ride.pass(() => {
      const { x, z } = ride.eye(sits);
      const [who, key] = ride.reveal.mock.calls.length > 0 ? [after, 'after' as const] : [before, 'before' as const];
      apart[key] = Math.min(apart[key], Math.hypot(x - who.x, z - who.y));
      return undefined;
    });
    expect(ride.isOver()).toBe(true);
    return apart;
  };
  const alone = await near(trip({ gait: 'cycle', sits }));
  expect(Math.max(alone.before, alone.after)).toBeLessThan(0.3);
  const people = { here: standingAt(before.x, before.y), there: standingAt(after.x, after.y) };
  const polite = await near(trip({ gait: 'cycle', sits, ...people }));
  expect(Math.min(polite.before, polite.after)).toBeGreaterThan(0.6);
});

it('drive_redLampsOfAVehicle_doNotColourTheMist', async () => {
  const lamp = (colour: number) => ({ colour, intensity: 1, reach: 8, x: 0, y: 1, z: 0 });
  const ride = trip({
    light(scene, { group }) {
      group.userData.lamps = [lamp(0xff1008), lamp(0xff1008), lamp(0xff1008)];
      scene.userData.lamps = [lamp(0xff1008), lamp(0x9fd0ff), lamp(0x9fd0ff)];
    },
  });
  await ride.pass(() => ride.mist() !== undefined);
  expect(ride.mist()?.material.uniforms.lamp.value).toEqual(new THREE.Color(0x9fd0ff));
  ride.controller.abort();
  await ride.pass(() => undefined);
});

it.each([100, 1500, 3500, 5200, 7000, 9000, 10_500])(
  'drive_skippedAfter%dMs_leavesEverythingInItsPlace',
  async (ms) => {
    const ride = trip();
    let passed = 0;
    await ride.pass(() => {
      passed += FRAME;
      return passed > ms;
    });
    ride.controller.abort();
    await vi.advanceTimersByTimeAsync(1000);
    await ride.done;
    if (ride.reveal.mock.calls.length > 0) {
      expectParked(ride.back);
      expectParked(ride.nearer);
      expect(ride.back.doors.at(-1)).toBe(1);
    }
    expect(ride.mist()).toBeUndefined();
    expect(ride.back.pane.renderOrder).toBe(0);
    expect(ride.mine.pane.renderOrder).toBe(0);
  }
);

it('drive_noBusLeadsBack_showsTheStreetAndLeavesTheRestToThePage', async () => {
  const ride = trip({ wayBack: false });
  await ride.pass(() => undefined);
  expect(ride.reveal).toHaveBeenCalledTimes(1);
  expect(ride.phases).toEqual(['boarding', 'riding']);
});

it('drive_underWay_leansAndRocksButNeverMuch', async () => {
  const ride = trip();
  let most = 0;
  await ride.pass(() => {
    const { x, z } = ride.mine.vehicle.group.rotation;
    most = Math.max(most, Math.abs(x), Math.abs(z));
    return ride.reveal.mock.calls.length > 0;
  });
  expect(most).toBeGreaterThan(0.004);
  expect(most).toBeLessThan(0.05);
});

it('drive_forSomebodyWhoWantsStillness_neitherLeansNorRocks', async () => {
  installMatchMedia(true);
  const ride = trip();
  await ride.pass(() => {
    for (const { vehicle } of [ride.mine, ride.back]) {
      expect(vehicle.group.rotation.x).toBeCloseTo(0, 12);
      expect(vehicle.group.rotation.z).toBeCloseTo(0, 12);
    }
    return false;
  });
  expect(ride.isOver()).toBe(true);
});

it('drive_underWay_keepsTheSnowOutOfTheBus', async () => {
  const ride = trip();
  await ride.pass(() => {
    const roofs = vi.mocked(ride.stage.world.setRoofs).mock.lastCall?.[0];
    if (!roofs || ride.changeStreets.mock.calls.length > 0) return ride.changeStreets.mock.calls.length > 0;
    expect(roofs[0].containsPoint(ride.eye().setY(2))).toBe(true);
    return false;
  });
  expect(ride.stage.world.setRoofs).toHaveBeenCalled();
});

it('drive_comingAndGoing_keepsTheSnowOutOfTheOthersToo', async () => {
  const ride = trip();
  const dry = new Set<string>();
  const at = ({ vehicle }: typeof ride.mine) => vehicle.group.getWorldPosition(new THREE.Vector3()).setY(2);
  await ride.pass(() => {
    const roofs = vi.mocked(ride.stage.world.setRoofs).mock.lastCall?.[0] ?? [];
    const there = ride.changeStreets.mock.calls.length > 0;
    const inSight = there ? { back: ride.back, nearer: ride.nearer } : { mine: ride.mine, aside: ride.aside };
    for (const [name, bus] of Object.entries(inSight))
      if (roofs.some((roof) => roof.containsPoint(at(bus)))) dry.add(name);
    return false;
  });
  expect([...dry].sort()).toEqual(['aside', 'back', 'mine', 'nearer']);
  const last = vi.mocked(ride.stage.world.setRoofs).mock.lastCall?.[0];
  expect(last).toHaveLength(2);
});
