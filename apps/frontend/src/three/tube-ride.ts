import * as THREE from 'three';
import { nodeDisplayName } from '../core/map-data';
import { eachFrame, inTurns } from './in-turns';
import type { NextStop, RideStage } from './ride-stage';
import { HALL } from './station-hall';
import { SIGHT } from './tube-bore';
import {
  ABOARD,
  ARCH,
  besideTheRail,
  doorNearest,
  heightAt,
  onwardsFrom,
  type Spot,
  tubeGround,
  WAY_IN,
  wayOut,
} from './tube-course';
import { PLATFORM } from './tube-platform';
import { raiseTubeRig, type TubeRig, WELL } from './tube-rig';
import { createWalker, type Lead, type Walker } from './tube-walker';
import { WayDown, wayDownOf } from './tube-way-down';
import { TUBE_TUNNEL } from './tunnel';
import type { VehicleHandle } from './vehicle-kit';

/** DEPTH must exceed FAR, or the city would show from below. */
const DEPTH = 64;
const FAR = 58;
const HAZE: [number, number] = [14, 60];
const BUILDING_MS = 7;

const HALL_LEVEL = WELL.y + HALL.floor;
const EYES = 1.7;
/** The real hall and the one below change places here, while one is still in front of the arch. */
const THRESHOLD = ARCH + 0.16;
const ARRIVED = ARCH + 0.85;
const UPSTAIRS = ARCH - 1.75;

/** Seconds. The door sounds and the brakes are timed to these. */
const DOORS = 0.55;
const STARTS = 0.62;
const BRAKES_HEARD = 1.5;
const OPENS = 0.5;
const DIP = 0.3;
const LOADING = 0.8;

const RUN = { pace: 16, pulling: 3.5, calm: 8 };
/** Metres after which nothing of the platform is left in the windows. */
const GONE = 24;
/** Beyond SIGHT, or the platform ahead would appear out of nothing. */
const COMING_IN = PLATFORM.half + SIGHT + 1.2;
const CRUISE = 0.9;
const LIGHTS_OUT = 0.34;
/** Seconds of darkness before the street is taken away, which can hold up a picture. */
const UNSEEN = 0.07;

const WAITS = { still: 0.8, calm: 1.6, most: 16 };
const PACE = { led: 2.9, late: 3.4, calm: 1.5 };
const LOOKS = 0.5;

const { smoothstep, clamp } = THREE.MathUtils;

function createDusk() {
  const shade = { value: 0 };
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      uniforms: { shade },
      vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: 'uniform float shade; void main() { gl_FragColor = vec4(0.004, 0.004, 0.005, shade); }',
      transparent: true,
      depthTest: false,
      depthWrite: false,
    })
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = 5000;
  mesh.visible = false;
  const set = new THREE.Group();
  set.add(mesh);
  return {
    set,
    draw(level: number) {
      shade.value = level;
      mesh.visible = level > 0;
    },
    dispose() {
      set.removeFromParent();
      mesh.geometry.dispose();
      mesh.material.dispose();
    },
  };
}

export async function travelByTube(stage: RideStage, fine = true): Promise<void> {
  const { world, vehicle, signal, setPhase } = stage;
  const { camera, scene } = world;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const style = vehicle.tunnelStyle ?? TUBE_TUNNEL;
  const way = wayDownOf(vehicle.group);
  const inHall = way?.viewFrom(way.worldToLocal(camera.position.clone())) === 'hall';
  setPhase('boarding');
  const rig = await inTurns(way?.give() ?? raiseTubeRig(style, fine, calm), signal, BUILDING_MS);
  if (signal.aborted) return rig.dispose();

  const { plan, look, root, train, platform, shaft } = rig;
  const dusk = createDusk();
  const walker = createWalker(camera, root, stage.turnBy, calm);
  const seen = { far: camera.far, below: false };
  const nameOf = (stop: number | undefined) => (stop === undefined ? '' : nodeDisplayName(stop, look.theme));
  const level = calm || look.level;

  function goBelow() {
    seen.below = true;
    rig.settle(vehicle.group, DEPTH);
    rig.show('below');
    const dark = new THREE.Color(style.wall).multiplyScalar(0.3);
    world.setBackdrop({ behind: dark, haze: dark, range: HAZE });
    const middle = new THREE.Vector3(WELL.x / 2, 0, 0).applyMatrix4(root.matrix);
    world.setRoofs([new THREE.Box3().setFromCenterAndSize(middle, new THREE.Vector3(120, 40, 120))]);
    camera.far = FAR;
    camera.updateProjectionMatrix();
  }
  function comeUp() {
    seen.below = false;
    world.setBackdrop(null);
    camera.far = seen.far;
    camera.updateProjectionMatrix();
  }
  const fade = (from: number, to: number, also: (dt: number) => void) => {
    let clock = 0;
    return eachFrame(signal, (dt) => {
      clock += dt;
      also(dt);
      dusk.draw(from + (to - from) * smoothstep(clock, 0, DIP));
      return clock >= DIP;
    });
  };
  const follow = (way: readonly Spot[], late: boolean) => leadAlong(walker, way, calm, late);

  let handed = false;
  try {
    platform.call(nameOf(stage.from), 0);
    walker.walkOn(tubeGround(plan, { crowd: 0, hall: look.london }));
    rig.settle(vehicle.group, 0);
    scene.add(root, dusk.set);
    rig.show('below');
    // `prepareHidden` notes only what is visible when it is called, so until then the whole rig has to be shown.
    const prepared = world.prepareHidden(way ? [dusk.set] : [root, dusk.set], signal);
    rig.show(inHall ? 'hall' : 'ahead');
    root.visible = true;

    if (inHall && !calm) {
      walker.begin(HALL_LEVEL);
      stage.walkIn(walker.carrier, walker.footing);
    } else {
      if (!way) await prepared;
      await fade(0, 1, rig.tick);
      let waited = 0;
      await eachFrame(signal, (dt) => {
        waited += dt;
        rig.tick();
        return rig.ready() || waited > LOADING;
      });
      if (signal.aborted) return;
      goBelow();
      walker.begin(0, EYES);
      stage.walkIn(walker.carrier, walker.footing);
      if (level) walker.stand([2.5, 0], 0, Math.PI / 2);
      else walker.stand([ARCH - 1.05, -0.3], HALL_LEVEL, Math.PI / 2);
      void fade(1, 0, () => undefined);
    }

    let clock = 0;
    let within = 0;
    await eachFrame(signal, (dt) => {
      clock += dt;
      walker.look(dt);
      if (!seen.below && walker.eye.x < THRESHOLD) goBelow();
      rig.tick();
      within = walker.eye.x < plan.aside + ABOARD ? within + dt : 0;
      const late = clock > WAITS.most;
      walker.seize(late);
      walker.carry(dt, follow(WAY_IN, late));
      return within > 0.2;
    });
    if (signal.aborted) return;

    const next = await underWay(stage, rig, walker, calm, nameOf(vehicle.targetNodeId));
    if (signal.aborted || !next) return;

    setPhase('alighting');
    shaft.meet(true);
    const door = doorNearest(plan, walker.eye.z);
    const out = wayOut(door);
    const { back } = next;
    const home = back ? wayDownOf(back.group) : null;
    const onFoot = home?.hall === true && !level;
    clock = 0;
    let up = false;
    await eachFrame(signal, (dt) => {
      clock += dt;
      walker.look(dt);
      if (up && (walker.eye.x > ARRIVED || walker.idle === 0)) return true;
      if (!onFoot && (level ? clock > 1.4 : walker.eye.x > UPSTAIRS)) return true;
      train.doors(smoothstep(clock, 0, OPENS));
      if (clock >= OPENS * 0.7 && clock - dt < OPENS * 0.7)
        walker.walkOn(tubeGround(plan, { crowd: 1, hall: look.london }));
      rig.tick();
      if (onFoot && !up && home && walker.eye.x > THRESHOLD) {
        up = true;
        next.reveal();
        comeUp();
        rig.settle(home, 0);
        rig.show('hall');
        rig.unlock();
      }
      const late = clock > WAITS.most;
      walker.seize(late);
      walker.carry(dt, clock > OPENS ? follow(out, late) : null);
      return false;
    });
    if (signal.aborted) return;

    if (!onFoot) {
      await fade(0, 1, (dt) => {
        walker.look(dt);
        rig.tick();
        walker.carry(dt, null);
      });
      if (signal.aborted) return;
      next.reveal();
      comeUp();
      if (back) standIn(back, camera, walker);
      root.visible = false;
      await fade(1, back ? 0 : 1, () => undefined);
    }
    if (back) back.group.attach(walker.carrier);
    if (home) {
      home.take(rig);
      handed = true;
    }
  } finally {
    if (seen.below) comeUp();
    dusk.dispose();
    if (!handed) rig.dispose();
  }
}

export function joinTheTube(station: VehicleHandle, fine: boolean): void {
  station.group.add(new WayDown(fine, null, station.tunnelStyle));
  station.travel = (stage) => travelByTube(stage, fine);
}

function leadAlong(walker: Walker, way: readonly Spot[], calm: boolean, late: boolean): Lead | null {
  if (!late && walker.idle < (calm ? WAITS.calm : WAITS.still)) return null;
  const at: Spot = [walker.eye.x, walker.eye.z];
  const next = onwardsFrom(at, way);
  const to = next && besideTheRail(at, next);
  const view = onwardsFrom(at, way, 2.6);
  const pace = late ? PACE.late : calm ? PACE.calm : PACE.led;
  if (!view) return { to, pace };
  const ahead = Math.hypot(at[0] - view[0], at[1] - view[1]);
  const lift = LOOKS * Math.atan2(heightAt(view[0]) - heightAt(at[0]), Math.max(ahead, 1));
  return { to, pace, facing: Math.atan2(at[0] - view[0], at[1] - view[1]), lift };
}

function standIn({ group, entrance }: VehicleHandle, camera: THREE.Camera, walker: Walker) {
  group.updateWorldMatrix(true, false);
  const from = group.worldToLocal(camera.position.clone().setY(0));
  const inside = entrance?.inside(from) ?? [new THREE.Vector3(0, EYES, 2)];
  const door = entrance?.way(from) ?? [new THREE.Vector3(0, EYES, 4)];
  const at = inside[inside.length - 1];
  const out = door[door.length - 1];
  walker.move(group, at, Math.atan2(at.x - out.x, at.z - out.z));
}

async function underWay(
  stage: RideStage,
  rig: TubeRig,
  walker: Walker,
  calm: boolean,
  destination: string
): Promise<NextStop | null> {
  const { signal, setPhase } = stage;
  const { plan, train, platform, shaft } = rig;
  const top = calm ? RUN.calm : RUN.pace;
  const pulling = (top * RUN.pulling) / RUN.pace + (calm ? 1.5 : 0);
  const braking = (2 * COMING_IN) / top;
  setPhase('riding');
  walker.seize(false);
  walker.walkOn(tubeGround(plan, { crowd: 0, shut: true }));

  let next: NextStop | null = null;
  let changed: 'no' | 'under way' | 'done' = 'no';
  async function change() {
    changed = 'under way';
    try {
      next = await stage.changeStreets();
    } finally {
      changed = 'done';
    }
  }
  let changing: Promise<void> | null = null;

  let clock = 0;
  let metres = 0;
  let speed = 0;
  let cruised = 0;
  let coming: { at: number; clock: number } | null = null;
  let rung = false;
  let dark = Number.POSITIVE_INFINITY;
  const hang = { along: 0, going: 0 };

  await eachFrame(signal, (dt) => {
    clock += dt;
    dark += dt;
    walker.look(dt);
    const before = speed;
    if (coming) {
      coming.clock = Math.min(braking, coming.clock + dt);
      const u = coming.clock / braking;
      speed = top * (1 - smoothstep(u, 0, 1));
      metres = coming.at - COMING_IN + top * braking * (u - u ** 3 + u ** 4 / 2);
    } else {
      speed = top * smoothstep(clock, STARTS, STARTS + pulling);
      metres += ((speed + before) / 2) * dt;
      if (clock > STARTS + pulling && changed === 'done') cruised += dt;
    }
    if (metres > GONE && dark === Number.POSITIVE_INFINITY) dark = 0;
    if (!changing && dark > UNSEEN && dark < Number.POSITIVE_INFINITY) {
      changing = change();
      changing.catch(() => undefined);
    }
    if (!coming && cruised > CRUISE) {
      coming = { at: metres + COMING_IN, clock: 0 };
      platform.call(destination, 1);
      shaft.meet(true);
    }
    if (coming && !rung && braking - coming.clock <= BRAKES_HEARD) {
      rung = true;
      setPhase('arriving');
    }

    const away = coming ? coming.at - metres : -metres;
    rig.run(metres, speed, away);
    train.doors(1 - smoothstep(clock, 0.02, DOORS));
    train.lamps(calm ? 1 : burning(dark), smoothstep(Math.abs(away), PLATFORM.half - 6, PLATFORM.half + 4));
    const force = dt > 0 ? (speed - before) / dt : 0;
    hang.going += (-33 * hang.along - 2.4 * hang.going + (33 * force) / 9.8) * dt;
    hang.along += hang.going * dt;
    const share = calm ? 0 : speed / RUN.pace;
    const rocks = Math.sin(metres * 0.41) * 0.6 + Math.sin(metres * 0.93 + 1) * 0.4;
    train.swing(clamp(calm ? 0 : hang.along, -0.6, 0.6), rocks * 0.07 * share);
    const joint = Math.sin(metres * 2.6) * 0.6 + Math.sin(metres * 5.9 + 2) * 0.4;
    rig.sway(rocks * 0.018 * share, joint * 0.008 * share, rocks * 0.0062 * share);
    walker.sway(joint * 0.0035 * share, rocks * 0.0042 * share);
    rig.tick();

    const late = coming !== null && braking - coming.clock < 3.2;
    walker.carry(dt, idling(walker, plan.aside, late ? -Math.PI / 2 : Math.PI, calm));
    return coming !== null && coming.clock >= braking;
  });
  if (changing) await changing;
  return next;
}

function idling(walker: Walker, aside: number, facing: number, calm: boolean): Lead | null {
  if (calm || walker.idle < WAITS.still * 1.6) return null;
  const { x, z } = walker.eye;
  const inTheWay = x > aside + 0.4 && Math.abs(z) < 0.7;
  return { to: inTheWay ? [aside + 0.05, z] : null, pace: 0.7, facing };
}

function burning(since: number): number {
  if (since < LIGHTS_OUT) return since < 0.05 ? 1 - since / 0.05 : 0;
  const after = since - LIGHTS_OUT;
  if (after < 0.06) return 0.65;
  return after < 0.11 ? 0.12 : 1;
}
