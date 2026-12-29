import * as THREE from 'three';
import { eachFrame } from '../in-turns';
import type { NextStop, RideStage } from '../ride-stage';
import { createRoomFooting } from '../room-footing';
import { block, type VehicleHandle } from '../vehicle-kit';
import { createFlume, createVeil, type Flume, goingRound, SITTING } from './room-slide-flume';
import { BOARDS, course, DOORWAY, FLOOR, MAT, MOUTH, PODIUM, SLIDE_ROOM, TOWER } from './room-slide-plan';

const EYE = 1.7;
const FOOTHOLD = block(-0.02, SITTING - EYE - 0.3, -0.02, 0.02, SITTING - EYE, 0.02);
const START = new THREE.Vector3(0, MOUTH.y - MOUTH.radius + SITTING, PODIUM.front - 0.12);
/** Any farther off, one sees more than the picture in the mouth when the flume replaces it. */
const THRESHOLD = -0.16;
const EDGE = START.z - MOUTH.z + THRESHOLD;
const BREATH = 0.15;
const DOWNWARD = -0.1;

const PACE = { walk: 2.6, push: 2.4, cruise: 12.5, gather: 0.9 };
const WAY = { least: 42, out: 26 };
const MATE = { far: 16, near: 6.4 };
const ROUND = { pull: 3, most: 4.3, brake: 3.2, seat: 0.8, lean: 0.05, dips: 0.55 };
/** Seconds that the sounds of stopping in journey-score.ts take until it stands. */
const STOPPING = 1.25;
const SECONDS = { fade: 0.55, aloft: 0.5, rise: 0.8 };

const { smoothstep, lerp, clamp } = THREE.MathUtils;

interface Rehearsing {
  prepareHidden?: (sets: readonly THREE.Object3D[], signal?: AbortSignal) => Promise<void>;
}

export const slideRide =
  (fine: boolean) =>
  async (stage: RideStage): Promise<void> => {
    const { vehicle, signal, setPhase } = stage;
    const world: RideStage['world'] & Rehearsing = stage.world;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const rider = new THREE.Object3D();
    rider.name = 'rider';
    vehicle.group.add(rider);
    const veil = createVeil();
    rider.add(veil.mesh);
    const flume = calm ? null : createFlume(fine);

    try {
      setPhase('boarding');
      let next: NextStop | null = null;
      if (flume) {
        flume.group.visible = false;
        flume.group.position.set(0, MOUTH.y - DEEP_DOWN, MOUTH.z);
        vehicle.group.add(flume.group);
        void world.prepareHidden?.([flume.group], signal);
        await toTheMouth(stage);
        if (signal.aborted) return;
        // Not before: only here the picture stands still and nobody sees the street.
        const change = changing(stage);
        const pace = await push(stage);
        if (signal.aborted) return;
        board(rider, stage);
        flume.group.visible = true;
        world.setBackdrop({ behind: PINK, haze: PINK, range: [20, 60] });
        world.setRoofs([UNDERGROUND.clone().applyMatrix4(vehicle.group.matrixWorld)]);
        next = await through(flume, rider, pace, veil.draw, change, signal);
      } else {
        board(rider, stage);
        setPhase('riding');
        await over(signal, SECONDS.fade, (share) => veil.draw(share));
        if (signal.aborted) return;
        next = await stage.changeStreets();
      }
      if (!next || signal.aborted) return;

      const { back, reveal } = next;
      flume?.dispose();
      world.setBackdrop(null);
      if (!back) {
        reveal();
        return;
      }
      back.group.add(rider);
      if (back.room !== SLIDE_ROOM) besideIt(rider, back);
      else if (calm) onTheMat(rider, 1);
      else aloft(rider, 0);
      reveal();
      const clears = over(signal, calm ? SECONDS.fade : SECONDS.fade + 0.15, (share) => veil.draw(1 - share), 3);
      if (calm || back.room !== SLIDE_ROOM) {
        setPhase('arriving');
        await clears;
      } else await roundTheTower(rider, setPhase, signal);
      if (!signal.aborted) setPhase('alighting');
    } finally {
      flume?.dispose();
      veil.dispose();
      world.setBackdrop(null);
    }
  };

const PINK = new THREE.Color(1, 0.7, 0.82);
const DEEP_DOWN = 60;
const UNDERGROUND = block(-20, -DEEP_DOWN - 50, -130, 20, -DEEP_DOWN + 10, 10);

const turnOf = (object: THREE.Object3D) =>
  new THREE.Euler().setFromQuaternion(object.getWorldQuaternion(new THREE.Quaternion()), 'YXZ').y;

function board(rider: THREE.Object3D, { vehicle, world, walkIn }: RideStage) {
  const { group } = vehicle;
  group.updateWorldMatrix(true, false);
  rider.position.copy(group.worldToLocal(world.camera.getWorldPosition(new THREE.Vector3())));
  rider.position.y -= SITTING;
  rider.rotation.set(0, turnOf(world.camera) - turnOf(group), 0);
  walkIn(rider, createRoomFooting([FOOTHOLD]));
}

interface Change {
  stop: Promise<NextStop>;
  state: 'building' | 'ready' | 'failed';
}

function changing(stage: RideStage): Change {
  const change: Change = { stop: stage.changeStreets(), state: 'building' };
  change.stop.then(
    () => {
      change.state = 'ready';
    },
    () => {
      change.state = 'failed';
    }
  );
  return change;
}

function wayToSlide({ x, y, z }: THREE.Vector3): THREE.Vector3[] {
  const outside = EYE + BOARDS;
  const way = [new THREE.Vector3(x, y, z)];
  const go = (...at: [number, number, number]) => way.push(new THREE.Vector3(...at));
  const indoors = Math.hypot(x, z - TOWER.z) < TOWER.foot && z < DOORWAY.back + 0.2;
  if (!indoors) {
    const aside = Math.abs(x) > 0.75;
    if (aside && z < 0.4) go(x, outside, 0.4);
    if (aside || z > 0.4) go(clamp(x, -0.45, 0.45), outside, 0.4);
    go(0, outside, -0.55);
    go(0, EYE + FLOOR, DOORWAY.back);
  }
  if (z > -2.05 || !indoors) go(0, EYE + FLOOR, -2.1);
  go(0, EYE + PODIUM.top - 0.12, PODIUM.front + 0.12);
  go(START.x, START.y, START.z);
  return way;
}

async function toTheMouth({ vehicle: { group }, world: { camera }, signal }: RideStage) {
  group.updateWorldMatrix(true, false);
  const eyes = group.worldToLocal(camera.getWorldPosition(new THREE.Vector3()));
  const way = new THREE.CatmullRomCurve3(wayToSlide(eyes), false, 'centripetal');
  const seconds = Math.max(1.1, way.getLength() / PACE.walk + 0.4);
  const before = camera.quaternion.clone();
  const after = new THREE.Quaternion().setFromEuler(new THREE.Euler(DOWNWARD, turnOf(group), 0, 'YXZ'));
  await over(signal, seconds, (share, clock) => {
    camera.position.copy(group.localToWorld(way.getPointAt(share)));
    camera.quaternion.slerpQuaternions(before, after, smoothstep(clock, 0, Math.min(seconds, 1.3)));
  });
}

async function push({ vehicle: { group }, world: { camera }, signal, setPhase }: RideStage) {
  let pace = 0.2;
  let gone = 0;
  let waits = BREATH;
  const eyes = new THREE.Vector3();
  await eachFrame(signal, (dt) => {
    waits -= dt;
    if (waits > 0) return false;
    if (gone === 0) setPhase('riding');
    pace += PACE.push * dt;
    gone = Math.min(EDGE, gone + pace * dt);
    camera.position.copy(group.localToWorld(eyes.copy(START).setZ(START.z - gone)));
    return gone >= EDGE;
  });
  return pace;
}

async function through(
  flume: Flume,
  rider: THREE.Object3D,
  start: number,
  draw: (level: number) => void,
  change: Change,
  signal: AbortSignal
): Promise<NextStop | null> {
  let [pace, s, slid, clock, gap] = [start, THRESHOLD, 0, 0, MATE.far];
  let last = Number.POSITIVE_INFINITY;
  const slide = (dt: number) => {
    pace += (PACE.cruise - pace) * (1 - Math.exp(-PACE.gather * dt));
    clock += dt;
    slid += pace * dt;
    s += pace * dt;
    if (last === Number.POSITIVE_INFINITY) s = goingRound(s);
    const wanted = lerp(MATE.far, MATE.near, smoothstep(clock, 0.3, 3.4)) + 0.9 * Math.sin(clock * 0.9);
    gap = s < last - 14 ? wanted : gap + 7 * dt;
    flume.seat(rider, s, pace);
    rider.position.add(flume.group.position);
    flume.lead(s + gap, pace, clock, 1 - smoothstep(s + gap, last - 8, last - 1));
    draw(smoothstep(s, last - 4, last));
  };
  slide(0);
  await eachFrame(signal, (dt) => {
    slide(dt);
    if (change.state === 'ready' && last === Number.POSITIVE_INFINITY && slid > WAY.least)
      last = flume.finish(s + WAY.out);
    return change.state === 'failed' || s >= last;
  });
  return signal.aborted ? null : change.stop;
}

const DOWN = (() => {
  const spots = Array.from({ length: 401 }, (_, i) => course(i / 400).at);
  spots.push(new THREE.Vector3(MAT.x, MAT.top, MAT.z - 0.12));
  let long = 0;
  return spots.map((at, i) => {
    if (i) long += at.distanceTo(spots[i - 1]);
    return { at, long };
  });
})();
const LONG_WAY = DOWN[DOWN.length - 1].long;

function onTheWay(s: number) {
  const i = clamp(
    DOWN.findIndex(({ long }) => long > s),
    1,
    DOWN.length - 1
  );
  const [from, to] = [DOWN[i - 1], DOWN[i]];
  const share = clamp((s - from.long) / (to.long - from.long), 0, 1);
  return { at: from.at.clone().lerp(to.at, share), along: to.at.clone().sub(from.at).normalize() };
}

function aloft(rider: THREE.Object3D, s: number) {
  const { at } = onTheWay(s);
  const ahead = onTheWay(Math.min(s + 0.5, LONG_WAY - 0.01)).along;
  const round = smoothstep(s, 0, 1.5) * (1 - smoothstep(s, LONG_WAY - 4, LONG_WAY - 1.5));
  rider.position.set(at.x, at.y + ROUND.seat - SITTING, at.z);
  rider.rotation.set(
    Math.asin(ahead.y) * ROUND.dips * round,
    Math.atan2(-ahead.x, -ahead.z),
    -ROUND.lean * round,
    'YXZ'
  );
}

function onTheMat(rider: THREE.Object3D, share: number) {
  rider.rotation.set(0, Math.PI, 0);
  const up = smoothstep(share, 0, 1);
  rider.position.set(MAT.x, MAT.top + lerp(ROUND.seat, EYE, up) - SITTING, MAT.z - 0.12 * (1 - up));
}

async function roundTheTower(rider: THREE.Object3D, setPhase: RideStage['setPhase'], signal: AbortSignal) {
  let [clock, s, pace] = [0, 0, 0];
  let rung = false;
  await eachFrame(signal, (dt) => {
    clock += dt;
    if (clock < SECONDS.aloft) return false;
    const left = LONG_WAY - s;
    pace = Math.min(pace + ROUND.pull * dt, ROUND.most, Math.sqrt(2 * ROUND.brake * left) + 0.05);
    s = Math.min(LONG_WAY, s + pace * dt);
    aloft(rider, s);
    if (!rung && Math.sqrt((2 * left) / ROUND.brake) <= STOPPING) {
      rung = true;
      setPhase('arriving');
    }
    return LONG_WAY - s < 0.01;
  });
  await over(signal, SECONDS.rise, (_, clock) => onTheMat(rider, clock / SECONDS.rise));
}

function besideIt(rider: THREE.Object3D, { entrance }: VehicleHandle) {
  const [door = new THREE.Vector3(0, EYE, 4)] = entrance?.way(new THREE.Vector3(0, EYE, 6)).slice(-1) ?? [];
  rider.position.copy(door).setY(door.y - SITTING);
  rider.rotation.set(0, Math.PI, 0);
}

async function over(
  signal: AbortSignal,
  seconds: number,
  act: (share: number, clock: number) => void,
  pictures = 0
): Promise<void> {
  let clock = 0;
  let waits = pictures;
  await eachFrame(signal, (dt) => {
    if (waits-- > 0) return false;
    clock = Math.min(seconds, clock + dt);
    act(smoothstep(clock, 0, seconds), clock);
    return clock >= seconds;
  });
}
