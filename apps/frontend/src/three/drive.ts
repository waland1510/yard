import * as THREE from 'three';
import { type Place, type Way, wayOff, wayTo } from './arrival-way';
import { canDrive, distance, hullOf, type Lane, lowering, noseOf, othersInLane, tailOf } from './in-the-way';
import { eachFrame } from './in-turns';
import type { LampMark } from './lamp-light';
import { createMist, MIST_ORDER, type Mist } from './mist';
import type { NextStop, RideStage } from './ride-stage';
import { createRoomFooting } from './room-footing';
import { type Room, roofOf, type VehicleHandle, type VehicleKind } from './vehicle-kit';

type Gait = NonNullable<Room['gait']>;

interface Manner {
  far: number;
  pace: number;
  pull: number;
  brake: number;
  lift?: number;
  backs?: number;
  passes?: number;
}

const GAITS: Record<Gait, Manner> = {
  road: { far: 24, pace: 11, pull: 3, brake: 2.4 },
  cycle: { far: 22, pace: 6.5, pull: 2, brake: 1.7, passes: -1.1 },
  rail: { far: 24, pace: 11, pull: 2.6, brake: 2.2 },
  air: { far: 28, pace: 14, pull: 3.4, brake: 2.8, lift: 0.7 },
  water: { far: 14, pace: 5, pull: 1.4, brake: 0.75, backs: 13 },
};
const CAB: Partial<Manner> = { far: 27, pace: 13, pull: 3.8, brake: 3 };

/** LEAD and STOPPING must match the sounds of leaving and of stopping in journey-score.ts. */
const LEAD: Record<VehicleKind, number> = { taxi: 0.65, bus: 1, river: 0.9, underground: 0.5 };
const STOPPING = 1.25;
const DOORS = 0.55;
const IN_THE_MIST = 1.6;
const AHEAD = 1.35;
const STREETLIGHT = 0xffc27a;
const PANES = 0.5;

const { smoothstep, clamp } = THREE.MathUtils;
const wantsStillness = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export async function drive(stage: RideStage): Promise<void> {
  const { vehicle, parked, signal, setPhase, world, snowing } = stage;
  const { room, kind } = vehicle;
  if (!room) return;
  const gait = room.gait ?? 'road';
  const manner: Manner = { ...GAITS[gait], ...(kind === 'taxi' && gait === 'road' ? CAB : {}) };
  const seat = room.seats?.[0]?.getCenter(new THREE.Vector3()) ?? { x: 0, z: 0 };
  const passing = { passes: manner.passes ?? 0, sits: seat };
  const body = createBody(vehicle, gait, manner);
  const mist = createMist(hullOf(vehicle), {
    ground: gait === 'water' ? 'water' : 'street',
    snowing,
    lamp: lampLight(world.scene, [vehicle, ...parked]),
  });
  mist.surround(vehicle.group);
  void world.prepareHidden([mist.set], signal);
  let glass = overTheMist(vehicle);
  let left: Settled | null = null;

  const go = (step: number, dt: number) => {
    body.roll(step, dt);
    mist.roll(body.metres, body.speed);
    mist.tick(dt);
    body.carrier.room?.roll?.(body.metres);
  };
  const keepDry = (inSight: readonly VehicleHandle[]) => world.setRoofs([...new Set(inSight)].flatMap(roofOf));

  try {
    setPhase('boarding');
    stage.walkIn(body.head, createRoomFooting([...room.solids, ...(room.gates ?? [])], room.seats));
    let clock = 0;
    await eachFrame(signal, (dt) => {
      clock += dt;
      room.doors?.(1 - smoothstep(clock, 0.1, 0.1 + DOORS));
      go(0, dt);
      return clock >= LEAD[kind];
    });
    if (signal.aborted) return;

    setPhase('riding');
    const off = wayOff(placeOf(vehicle), passing, manner.far, stage.crowd);
    await leave(body, off, manner, others(vehicle, parked, 1), mist, go, () => keepDry([vehicle, ...parked]), signal);
    if (signal.aborted) return;

    let next: NextStop | null = null;
    let over = false;
    let steady = manner.pace;
    let way: Way | null = null;
    const changing = stage.changeStreets().then((stop) => {
      next = stop;
      if (!stop.back?.room) return;
      way = manner.backs
        ? berthing(placeOf(stop.back), manner.backs)
        : wayTo(placeOf(stop.back), tailOf(vehicle), stop.footing, passing, stop.crowd);
      steady = paceFor(way.length, manner) * (manner.backs ? -1 : 1);
    });
    const settle = () => {
      over = true;
    };
    changing.then(settle, settle);
    clock = 0;
    await eachFrame(signal, (dt) => {
      clock += dt;
      go((body.speed + (steady - body.speed) * (1 - Math.exp(-1.8 * dt))) * dt, dt);
      return over && clock >= IN_THE_MIST && Math.abs(body.speed - steady) < 0.6;
    });
    await changing;
    const stop = next as NextStop | null;
    if (!stop || signal.aborted) return;
    const { back } = stop;
    if (!back?.room || !way) {
      stop.reveal();
      return;
    }

    glass();
    const { driven: convoy, fixed } = manner.backs ? NOBODY : others(back, stop.vehicles, -1);
    left = settled([back, ...convoy, ...fixed]);
    mist.surround(back.group);
    glass = overTheMist(back);
    body.moveTo(back);
    back.room.doors?.(0);
    const follow = convoy.map((each) => ({ each, gap: distance(back, each) }));
    const route: Way = way;
    const past = fixed.map((each) => ({
      lower: lowering(each),
      room: distance(back, each) - tailOf(back) - noseOf(each),
    }));
    const place = (s: number) => {
      body.place(route.at(s));
      for (const { each, gap } of follow) stand(each, route.at(s - gap));
      for (const { lower, room } of past) lower(room - (route.length - s));
    };
    place(0);
    stop.reveal();
    await arrive(route, Math.abs(steady), manner, mist, go, place, () => keepDry(stop.vehicles), setPhase, signal);
    if (signal.aborted) return;

    clock = 0;
    const doors = back.room.doors;
    await eachFrame(signal, (dt) => {
      clock += dt;
      doors?.(smoothstep(clock, 0.15, 0.15 + DOORS));
      go(0, dt);
      return clock >= 0.15 + DOORS;
    });
    setPhase('alighting');
  } finally {
    glass();
    mist.dispose();
    left?.();
    body.straighten();
    body.carrier.room?.doors?.(1);
  }
}

type Go = (step: number, dt: number) => void;

async function leave(
  body: Body,
  way: (s: number) => Place,
  { far, pace, pull }: Manner,
  { driven, fixed }: Lane,
  mist: Mist,
  go: Go,
  keepDry: () => void,
  signal: AbortSignal
) {
  const { carrier } = body;
  const starts = driven.map((each) => ({ each, start: placeOf(each) }));
  const past = fixed.map((each) => ({
    lower: lowering(each),
    room: distance(carrier, each) - noseOf(carrier) - tailOf(each),
  }));
  let gone = 0;
  let pulling = 0;
  await eachFrame(signal, (dt) => {
    pulling += (pull - pulling) * (1 - Math.exp(-4 * dt));
    const step = Math.min(pace, body.speed + pulling * dt) * dt;
    gone += step;
    body.place(way(gone));
    for (const { each, start } of starts) stand(each, onwards(start, gone * AHEAD));
    for (const { lower, room } of past) lower(room - gone * AHEAD);
    go(step, dt);
    keepDry();
    mist.thicken(smoothstep(gone, far * 0.12, far));
    return gone >= far;
  });
}

const brakingFrom = (pace: number, brake: number) => pace ** 2 / (2 * brake);

const paceFor = (length: number, { pace, brake }: Manner) => Math.min(pace, Math.sqrt(2 * brake * length * 0.92));

async function arrive(
  way: Way,
  pace: number,
  { brake }: Manner,
  mist: Mist,
  go: Go,
  place: (s: number) => void,
  keepDry: () => void,
  setPhase: RideStage['setPhase'],
  signal: AbortSignal
) {
  const braking = brakingFrom(pace, brake);
  const cruise = Math.max(0, way.length - braking) / pace;
  const seconds = cruise + pace / brake;
  let clock = 0;
  let gone = 0;
  let rung = false;
  await eachFrame(signal, (dt) => {
    clock = Math.min(seconds, clock + dt);
    const s = clock < cruise ? pace * clock : way.length - (brake / 2) * (seconds - clock) ** 2;
    place(s);
    go(way.backwards ? gone - s : s - gone, dt);
    gone = s;
    keepDry();
    mist.thicken(1 - smoothstep(clock, 0.1, Math.min(3, seconds * 0.6)));
    if (!rung && seconds - clock <= STOPPING) {
      rung = true;
      setPhase('arriving');
    }
    return clock >= seconds;
  });
}

const placeOf = ({ group }: VehicleHandle): Place => ({
  x: group.position.x,
  z: group.position.z,
  yaw: group.rotation.y,
});
const onwards = ({ x, z, yaw }: Place, metres: number): Place => ({
  x: x + Math.sin(yaw) * metres,
  z: z + Math.cos(yaw) * metres,
  yaw,
});

function stand({ group }: VehicleHandle, { x, z, yaw }: Place) {
  group.position.setX(x).setZ(z);
  group.rotation.y = yaw;
}

function berthing(berth: Place, out: number): Way {
  return { length: out, backwards: true, at: (s) => onwards(berth, out - s) };
}

const NOBODY: Lane = { driven: [], fixed: [] };
const others: typeof othersInLane = (vehicle, parked, side) =>
  canDrive(vehicle) ? othersInLane(vehicle, parked, side) : NOBODY;

type Settled = () => void;

function settled(vehicles: readonly VehicleHandle[]): Settled {
  const places = vehicles.map((each) => ({ each, place: placeOf(each), y: each.group.position.y }));
  return () => {
    for (const { each, place, y } of places) {
      stand(each, place);
      each.group.position.y = y;
    }
  };
}

interface Body {
  readonly head: THREE.Object3D;
  readonly carrier: VehicleHandle;
  readonly metres: number;
  readonly speed: number;
  roll: Go;
  place: (place: Place) => void;
  moveTo: (vehicle: VehicleHandle) => void;
  straighten: () => void;
}

const LEAN = { stiffness: 5.5, damping: 0.42, turn: 0.0095, step: 0.013, most: 3.2 };

function createBody(vehicle: VehicleHandle, gait: Gait, { pace, lift = 0 }: Manner): Body {
  const still = wantsStillness();
  const head = new THREE.Object3D();
  head.name = 'head';
  let carrier = vehicle;
  let place = placeOf(vehicle);
  let level = vehicle.group.position.y;
  let [metres, speed, clock] = [0, 0, 0];
  let [lean, leaning] = [0, 0];
  carrier.group.add(head);

  function settle() {
    const { group } = carrier;
    const share = Math.min(1, Math.abs(speed) / pace);
    const { pitch, roll, heave } = still ? CALM : rocking(gait, metres, clock);
    group.rotation.set(-lean * LEAN.turn + pitch * share, place.yaw, roll * share, 'YXZ');
    group.position.set(place.x, level + heave * share + lift * smoothstep(share, 0.05, 0.6), place.z);
    head.position.set(roll * share * 1.4, -heave * share * 0.4, -lean * LEAN.step);
  }

  return {
    head,
    get carrier() {
      return carrier;
    },
    get metres() {
      return metres;
    },
    get speed() {
      return speed;
    },
    roll(step, dt) {
      const before = speed;
      if (dt > 0) speed = step / dt;
      metres += step;
      clock += dt;
      const force = still || dt <= 0 ? 0 : clamp((speed - before) / dt, -LEAN.most, LEAN.most);
      leaning += (LEAN.stiffness ** 2 * (force - lean) - 2 * LEAN.damping * LEAN.stiffness * leaning) * dt;
      lean += leaning * dt;
      settle();
    },
    place(next) {
      place = next;
      settle();
    },
    moveTo(next) {
      carrier = next;
      place = placeOf(next);
      level = next.group.position.y;
      next.group.add(head);
      settle();
    },
    straighten() {
      const { group } = carrier;
      group.rotation.set(0, group.rotation.y, 0);
      group.position.y = level;
      head.position.setScalar(0);
    },
  };
}

const CALM = { pitch: 0, roll: 0, heave: 0 };

function rocking(gait: Gait, m: number, t: number): typeof CALM {
  const { sin } = Math;
  switch (gait) {
    case 'cycle':
      return {
        pitch: 0.0016 * sin(m * 1.9),
        roll: 0.011 * sin(m * 0.7) + 0.003 * sin(m * 1.9),
        heave: 0.005 * sin(m * 3),
      };
    case 'road':
      return {
        pitch: 0.0022 * sin(m * 1.31) + 0.0014 * sin(m * 2.9 + 1),
        roll: 0.0036 * sin(m * 0.53 + 2) + 0.0018 * sin(m * 1.9),
        heave: 0.007 * sin(m * 1.7) + 0.0035 * sin(m * 4.1 + 2),
      };
    case 'rail':
      return { pitch: 0.0008 * sin(m * 1.1), roll: 0.0042 * sin(m * 0.42), heave: 0.003 * sin(m * 2.6) };
    case 'air':
      return { pitch: 0.007 * sin(t * 0.9), roll: 0.009 * sin(t * 0.7 + 1), heave: 0.06 * sin(t * 1.1) };
    case 'water':
      return { pitch: 0.009 * sin(t * 0.8), roll: 0.013 * sin(t * 0.62 + 1), heave: 0.045 * sin(t * 0.9) };
  }
}

function overTheMist({ group }: VehicleHandle): () => void {
  const raised: { pane: THREE.Object3D; order: number }[] = [];
  const box = new THREE.Box3();
  group.updateWorldMatrix(true, true);
  const inward = group.matrixWorld.clone().invert();
  group.traverse((pane) => {
    if (!(pane instanceof THREE.Mesh) || pane.name === 'mist') return;
    if (![pane.material].flat().some(({ transparent }: THREE.Material) => transparent)) return;
    const { geometry } = pane;
    if (!geometry.boundingBox) geometry.computeBoundingBox();
    box.copy(geometry.boundingBox).applyMatrix4(pane.matrixWorld).applyMatrix4(inward);
    if (box.max.y < PANES) return;
    raised.push({ pane, order: pane.renderOrder });
    pane.renderOrder = MIST_ORDER + 1;
  });
  return () => {
    for (const { pane, order } of raised.splice(0)) pane.renderOrder = order;
  };
}

/** The colour of most of the light in the street. A vehicle's own lamps do not count: some are red. */
function lampLight(scene: THREE.Object3D, vehicles: readonly VehicleHandle[]): THREE.Color {
  const light = new Map<number, number>();
  const waiting = [scene];
  for (let object = waiting.pop(); object; object = waiting.pop()) {
    if (vehicles.some(({ group }) => group === object)) continue;
    for (const { colour, intensity } of (object.userData.lamps as LampMark[] | undefined) ?? [])
      light.set(colour, (light.get(colour) ?? 0) + intensity);
    waiting.push(...object.children);
  }
  const [most] = [...light].sort((a, b) => b[1] - a[1]);
  return new THREE.Color(most?.[0] ?? STREETLIGHT);
}
