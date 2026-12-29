import * as THREE from 'three';
import { ALIGHT_MS, DARK_MS, JOURNEY_TIMING, type JourneyMode, type JourneyPhase } from '../core/journey-timing';
import { nodeDisplayName } from '../core/map-data';
import type { ThemeName } from '../core/theme-registry';
import { type Cabin, createCabin } from './cabin';
import { type Lane, lowering, othersInLane } from './in-the-way';
import { drawn } from './in-turns';
import type { Standing } from './step-out';
import { createTunnelRig, TUBE_TUNNEL, type TunnelStyle } from './tunnel';
import { isInside, isWithinHull } from './vehicle-kit';
import type { VehicleHandle, VehicleKind } from './vehicles';
import type { World } from './world';

interface RideConfig {
  /** Forward speed in world units per second. */
  speed: number;
  /** Camera Y at the start of the ride (eye height inside the vehicle). */
  cameraY: number;
  /** Vertical micro-bob amplitude (m) and frequency (Hz). */
  bobAmp: number;
  bobHz: number;
  /** Lateral sway amplitude (m) and frequency (Hz). */
  swayAmp: number;
  swayHz: number;
}

const CONFIGS: Record<VehicleKind, RideConfig> = {
  taxi: { speed: 28, cameraY: 1.25, bobAmp: 0.015, bobHz: 1.2, swayAmp: 0.025, swayHz: 0.6 },
  bus: { speed: 18, cameraY: 2.7, bobAmp: 0.02, bobHz: 0.9, swayAmp: 0.04, swayHz: 0.4 },
  underground: { speed: 40, cameraY: 1.6, bobAmp: 0, bobHz: 0, swayAmp: 0, swayHz: 0 },
  river: { speed: 8, cameraY: 2.3, bobAmp: 0.06, bobHz: 0.4, swayAmp: 0.05, swayHz: 0.3 },
};

const DUSK_MS = 380;
const DAWN_MS = 420;
const SEATING_MS = 280;

/** Where the player arrives at the new node: the stop that leads back to the node they
 *  came from. `forward` is the world-space travel direction on arrival (toward the junction). */
export interface ArrivalAnchor {
  kind: VehicleKind;
  position: THREE.Vector3;
  forward: THREE.Vector3;
  /** The vehicle the player is riding in — hidden until they step out of it. */
  hide?: Pick<VehicleHandle, 'group' | 'hitMesh'>;
  stepOut?: () => Standing | null;
  /** Ease into a landmark view before the map returns. */
  establishingShot?: boolean;
  room?: TunnelStyle['room'];
}

const BOOKING_HALL = 2.8;
const CLEARED = 5;

export interface RideOverlay {
  signal: AbortSignal;
  setFade: (alpha: number, transitionMs?: number) => void;
  setPhase: (phase: JourneyPhase) => void;
}

/** Pass it exactly when `built` in journey-view.tsx is true. */
export interface RideSetting {
  theme: ThemeName;
  hushed: boolean;
}

type RideWorld = Pick<World, 'scene' | 'camera' | 'prepare' | 'setBackdrop'>;

/** A skip ends the animation only. Every mode swaps streets exactly once. */
export async function playRide(
  world: RideWorld,
  vehicle: VehicleHandle,
  overlay: RideOverlay,
  mode: JourneyMode,
  swapScene: () => ArrivalAnchor | undefined,
  setting?: RideSetting,
  parked: readonly VehicleHandle[] = []
): Promise<void> {
  if (mode === 'instant') {
    swapScene();
    return;
  }
  try {
    if (mode === 'quick') {
      await tween(overlay.signal, 220, (t) => overlay.setFade(ease(t)));
      swapScene();
      await world.prepare(overlay.signal);
    } else {
      const seat = takeSeat(world, vehicle, overlay, setting);
      try {
        await cinematicRide(world, vehicle, overlay, swapScene, seat, parked);
      } finally {
        seat.leave();
      }
    }
  } finally {
    // Quick fades back over the updated board, so a map player never sees a flash of street view.
    overlay.setFade(0, mode === 'quick' ? 320 : 0);
  }
}

interface Seat {
  fine: boolean;
  settle: (out?: number) => void;
  dim: (dark: number) => void;
  arrive: () => void;
  leave: () => void;
}

function takeSeat(world: RideWorld, vehicle: VehicleHandle, overlay: RideOverlay, setting?: RideSetting): Seat {
  const { scene, camera } = world;
  const boarded = performance.now();
  const seconds = () => (performance.now() - boarded) / 1000;
  let cabin: Cabin | null =
    setting === undefined
      ? null
      : createCabin(scene, {
          ...setting,
          kind: vehicle.kind,
          place: nodeDisplayName(vehicle.targetNodeId, setting.theme),
          stop: vehicle.targetNodeId,
          raining: scene.getObjectByName('rain')?.visible ?? false,
          steady: prefersStillness(),
        });
  return {
    fine: setting !== undefined,
    settle: (out) => cabin?.follow(camera, seconds(), out),
    dim: (dark) => (cabin ? cabin.dim(dark) : overlay.setFade(dark)),
    arrive: () => cabin?.arrive(seconds()),
    leave: () => {
      cabin?.dispose();
      cabin = null;
    },
  };
}

const prefersStillness = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

async function cinematicRide(
  world: RideWorld,
  vehicle: VehicleHandle,
  overlay: RideOverlay,
  swapScene: () => ArrivalAnchor | undefined,
  seat: Seat,
  parked: readonly VehicleHandle[]
): Promise<void> {
  const cfg = CONFIGS[vehicle.kind];
  const timing = JOURNEY_TIMING[vehicle.kind];
  const camera = world.camera;
  const startPos = camera.position.clone();
  const startQuat = camera.quaternion.clone();

  const vehicleWorld = new THREE.Vector3();
  vehicle.group.getWorldPosition(vehicleWorld);

  // World-space ride forward direction.
  const rideForward = vehicle.rideForwardLocal.clone().applyQuaternion(vehicle.group.quaternion).normalize();
  // Lateral direction (right side of forward, used for sway)
  const rideRight = new THREE.Vector3(0, 1, 0).cross(rideForward).normalize();

  const ahead = othersInLane(vehicle, parked, 1);

  // Where the camera should sit at the start of the ride.
  const seatPos = vehicleWorld.clone();
  seatPos.y = cfg.cameraY;
  const entered = isInside(vehicle, startPos);
  const inHall = vehicle.kind === 'underground' && entered ? startPos.clone().sub(vehicleWorld).dot(rideForward) : 0;
  seatPos.add(rideForward.clone().multiplyScalar(Math.max(0.6, inHall)));

  // Look direction during ride
  const lookTarget = seatPos.clone().add(rideForward.clone().multiplyScalar(40));
  if (vehicle.kind === 'underground') {
    // Look slightly down into the stairwell during the approach.
    lookTarget.y -= 8;
  }
  const finalQuat = new THREE.Quaternion();
  const lookM = new THREE.Matrix4();
  lookM.lookAt(seatPos, lookTarget, new THREE.Vector3(0, 1, 0));
  finalQuat.setFromRotationMatrix(lookM);

  overlay.setPhase('boarding');
  await tween(overlay.signal, timing.approachMs, (t) => {
    const e = ease(t);
    camera.position.lerpVectors(startPos, seatPos, e);
    camera.quaternion.copy(startQuat).slerp(finalQuat, e);
    const seated = entered ? t : 1 - ((1 - t) * timing.approachMs) / SEATING_MS;
    if (vehicle.kind === 'underground') return;
    if (seated > -0.15) setShown(vehicle.group, false);
    if (seated > 0) seat.settle(1 - ease(seated));
  });

  if (!overlay.signal.aborted) {
    setShown(vehicle.group, false);
    overlay.setPhase('riding');
    if (vehicle.kind === 'underground') {
      await playUndergroundRide(world, vehicle, seatPos, rideForward, timing.rideMs, overlay.signal, seat);
    } else {
      await playRoadRide(
        camera,
        seatPos,
        rideForward,
        rideRight,
        finalQuat,
        cfg,
        timing.rideMs,
        overlay.signal,
        seat,
        ahead
      );
    }
  }

  seat.dim(1);
  if (overlay.signal.aborted) {
    overlay.setFade(1);
    await drawn();
  }
  const anchor = swapScene();
  if (overlay.signal.aborted) return;
  const restPos = camera.position.clone();
  const restQuat = camera.quaternion.clone();

  seat.settle();
  await world.prepare(overlay.signal);
  await tween(overlay.signal, DARK_MS, () => seat.settle());
  if (overlay.signal.aborted) return;
  overlay.setPhase('arriving');
  seat.arrive();

  if (anchor) {
    await playArrival(camera, anchor, cfg, timing.arriveMs, overlay, seat, restPos, restQuat);
  } else {
    await tween(overlay.signal, DAWN_MS, (t) => {
      seat.settle();
      seat.dim(1 - t);
    });
    overlay.setPhase('alighting');
  }
}

/**
 * Some vehicles carry a lamp. Switching that off as well would change how many lights the scene
 * has, and the whole street would stop to recompile.
 */
function setShown(vehicle: THREE.Object3D, shown: boolean) {
  vehicle.traverse((part) => {
    if (part instanceof THREE.Light) return;
    if (shown) part.layers.enable(0);
    else part.layers.disable(0);
  });
}

async function playArrival(
  camera: THREE.PerspectiveCamera,
  anchor: ArrivalAnchor,
  cfg: RideConfig,
  arriveMs: number,
  overlay: RideOverlay,
  seat: Seat,
  restPos: THREE.Vector3,
  restQuat: THREE.Quaternion
) {
  const forward = anchor.forward.clone().setY(0).normalize();
  const right = new THREE.Vector3(0, 1, 0).cross(forward).normalize();
  const underground = anchor.kind === 'underground';
  const { hide } = anchor;
  if (hide) setShown(hide.group, false);

  const start = anchor.position.clone();
  const end = anchor.position.clone();
  if (underground) {
    start.add(forward.clone().multiplyScalar(-(anchor.room ?? BOOKING_HALL)));
    start.y = 1.6;
    end.add(forward.clone().multiplyScalar(0.9));
    end.y = 1.6;
  } else {
    start.add(forward.clone().multiplyScalar(-24));
    start.y = cfg.cameraY;
    end.add(forward.clone().multiplyScalar(1.0));
    end.y = cfg.cameraY;
  }
  // Road arrivals run down the centreline — clear of both parking lanes and whatever
  // is parked further along — and only swing into the stop's lane at the end.
  const laneOffset = underground ? 0 : anchor.position.dot(right);
  start.add(right.clone().multiplyScalar(-laneOffset));

  await tween(overlay.signal, arriveMs, (t) => {
    // The gates of the booking hall would cut through the carriage, so he waits for its doors.
    const e = underground ? THREE.MathUtils.smoothstep(t, 0.15, 1) : easeArrive(t);
    const elapsed = (t * arriveMs) / 1000;
    const pos = start.clone().lerp(end, e);
    const swing = THREE.MathUtils.smoothstep(e, 0.55, 1.0);
    pos.add(right.clone().multiplyScalar(laneOffset * (swing - e)));
    let pitch = 0;
    if (!underground) {
      pos.y += Math.sin(elapsed * cfg.bobHz * Math.PI * 2) * cfg.bobAmp * (1 - e);
      pos.add(right.clone().multiplyScalar(Math.sin(elapsed * cfg.swayHz * Math.PI * 2) * cfg.swayAmp * (1 - e)));
      pitch = -0.05 * Math.max(0, 1 - Math.abs(t - 0.85) / 0.15);
    }
    camera.position.copy(pos);
    camera.quaternion.copy(quatLookAlong(forward, pitch));

    seat.settle();
    seat.dim(1 - Math.min(1, (t * arriveMs) / DAWN_MS));
  });
  overlay.setPhase('alighting');

  const standing = anchor.stepOut?.();
  if (standing) {
    restPos = standing.position;
    restQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(standing.pitch, standing.yaw, 0, 'YXZ'));
  }
  const alightFrom = camera.position.clone();
  const alightQuat = camera.quaternion.clone();
  const establish = anchor.establishingShot && !prefersStillness();
  await tween(overlay.signal, establish ? 1450 : ALIGHT_MS, (t) => {
    const e = ease(t);
    camera.position.lerpVectors(alightFrom, restPos, e);
    const pan = establish ? THREE.MathUtils.smoothstep(t, 0, 0.78) : e;
    camera.quaternion.copy(alightQuat).slerp(restQuat, pan);
    if (t > 0.35) seat.leave();
    if (t > 0.45 && hide && !isWithinHull(hide, camera.position)) setShown(hide.group, true);
  });
  if (hide) setShown(hide.group, true);
}

const UP = new THREE.Vector3(0, 1, 0);
const ORIGIN = new THREE.Vector3();

function quatLookAlong(forward: THREE.Vector3, pitch: number): THREE.Quaternion {
  const m = new THREE.Matrix4().lookAt(ORIGIN, forward, UP);
  const q = new THREE.Quaternion().setFromRotationMatrix(m);
  return q.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, 0, 0)));
}

function easeArrive(t: number): number {
  return 1 - (1 - t) ** 2.4;
}

async function playRoadRide(
  camera: THREE.PerspectiveCamera,
  rideStart: THREE.Vector3,
  rideForward: THREE.Vector3,
  rideRight: THREE.Vector3,
  finalQuat: THREE.Quaternion,
  cfg: RideConfig,
  rideMs: number,
  signal: AbortSignal,
  seat: Seat,
  { driven, fixed }: Lane
) {
  const totalDistance = cfg.speed * (rideMs / 1000);
  const past = fixed.map((each) => ({ lower: lowering(each), at: each.group.position.clone() }));
  let gone = 0;
  await tween(signal, rideMs, (t) => {
    const distance = totalDistance * easeForward(t);
    for (const { group } of driven) group.position.addScaledVector(rideForward, (distance - gone) * 1.6);
    gone = distance;
    // Convert progress to absolute elapsed seconds for time-based oscillations
    const elapsed = t * (rideMs / 1000);

    // Smooth, slow vertical micro-bob — vehicle bouncing on suspension
    const bobY = Math.sin(elapsed * cfg.bobHz * Math.PI * 2) * cfg.bobAmp;
    // Slow lateral sway (different frequency so it doesn't sync with bob)
    const swayX = Math.sin(elapsed * cfg.swayHz * Math.PI * 2 + 0.7) * cfg.swayAmp;

    const pos = rideStart
      .clone()
      .add(rideForward.clone().multiplyScalar(distance))
      .add(rideRight.clone().multiplyScalar(swayX));
    pos.y += bobY;
    camera.position.copy(pos);
    for (const { lower, at } of past) lower(Math.hypot(at.x - pos.x, at.z - pos.z) - CLEARED);

    // Slight forward pitch when accelerating, then settle.
    const pitchKick = -0.04 * Math.max(0, 1 - t * 3); // strongest at t=0, gone by t=0.33
    // Mild roll from sway
    const rollFromSway = -swayX * 0.4;
    const sway = new THREE.Quaternion().setFromEuler(new THREE.Euler(pitchKick, 0, rollFromSway, 'YXZ'));
    camera.quaternion.copy(finalQuat).multiply(sway);

    seat.settle();
    seat.dim(dusk(t, rideMs));
  });
}

async function playUndergroundRide(
  world: RideWorld,
  vehicle: VehicleHandle,
  start: THREE.Vector3,
  forward: THREE.Vector3,
  rideMs: number,
  signal: AbortSignal,
  seat: Seat
) {
  const { camera, scene } = world;
  const style = vehicle.tunnelStyle ?? TUBE_TUNNEL;
  const destination = nodeDisplayName(vehicle.targetNodeId, 'classic');
  const rig = createTunnelRig(style, { start, forward, destination, steady: prefersStillness(), fine: seat.fine });
  const { far } = camera;
  const dark = new THREE.Color(style.wall).multiplyScalar(style.train ? 0.3 : 0.7);
  scene.add(rig.group);
  world.setBackdrop({ behind: dark, haze: dark, range: [8, style.train ? 34 : 52] });
  // Nothing past the end of the tunnel can be seen, so the city above need not be drawn.
  camera.far = 120;
  camera.updateProjectionMatrix();
  try {
    await tween(signal, rideMs, (t) => {
      rig.travel(camera, t);
      seat.settle();
      seat.dim(dusk(t, rideMs));
    });
  } finally {
    scene.remove(rig.group);
    rig.dispose();
    world.setBackdrop(null);
    camera.far = far;
    camera.updateProjectionMatrix();
  }
}

/** How dark it is outside as one street gives way to the next. */
function dusk(t: number, rideMs: number): number {
  return Math.max(0, 1 - ((1 - t) * rideMs) / DUSK_MS);
}

/** Finish on the last frame even when skipped, restoring the arrival camera and vehicle. */
export function tween(signal: AbortSignal, ms: number, onFrame?: (t: number) => void): Promise<void> {
  return new Promise((resolve) => {
    if (signal.aborted) {
      onFrame?.(1);
      resolve();
      return;
    }
    const start = performance.now();
    let frame: number;
    const finish = () => {
      signal.removeEventListener('abort', finish);
      cancelAnimationFrame(frame);
      onFrame?.(1);
      resolve();
    };
    function step(now: number) {
      const t = (now - start) / ms;
      if (t >= 1) return finish();
      onFrame?.(Math.max(0, t));
      frame = requestAnimationFrame(step);
    }
    signal.addEventListener('abort', finish);
    frame = requestAnimationFrame(step);
  });
}

export function ease(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
}

function easeForward(t: number): number {
  // Accelerate then cruise — feels like a vehicle pulling away.
  // Distance fraction goes 0 → 1 smoothly with weighty acceleration.
  if (t < 0.25) {
    const u = t / 0.25;
    return 0.18 * u * u; // slow start
  }
  const u = (t - 0.25) / 0.75;
  return 0.18 + 0.82 * (1 - (1 - u) ** 2);
}
