import * as THREE from 'three';
import { ALIGHT_MS, DARK_MS, JOURNEY_TIMING, type JourneyMode, type JourneyPhase } from '../core/journey-timing';
import { nodeDisplayName } from '../core/map-data';
import { createTunnelRig, TUBE_TUNNEL } from './tunnel';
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

/** Where the player arrives at the new node: the stop that leads back to the node they
 *  came from. `forward` is the world-space travel direction on arrival (toward the junction). */
export interface ArrivalAnchor {
  kind: VehicleKind;
  position: THREE.Vector3;
  forward: THREE.Vector3;
  /** The vehicle the player is riding in — hidden until they step out of it. */
  hide?: THREE.Object3D;
  /** Ease into a landmark view before the map returns. */
  establishingShot?: boolean;
}

export interface RideOverlay {
  signal: AbortSignal;
  setFade: (alpha: number, transitionMs?: number) => void;
  setPhase: (phase: JourneyPhase) => void;
}

type RideWorld = Pick<World, 'scene' | 'camera' | 'prepare'>;

/** A skip ends the animation only. Every mode swaps streets exactly once. */
export async function playRide(
  world: RideWorld,
  vehicle: VehicleHandle,
  overlay: RideOverlay,
  mode: JourneyMode,
  swapScene: () => ArrivalAnchor | undefined
): Promise<void> {
  if (mode === 'instant') {
    swapScene();
    return;
  }
  try {
    if (mode === 'quick') {
      await tween(overlay.signal, 220, (t) => overlay.setFade(ease(t)));
      swapScene();
    } else {
      await cinematicRide(world, vehicle, overlay, swapScene);
    }
  } finally {
    // Quick fades back over the updated board, so a map player never sees a flash of street view.
    overlay.setFade(0, mode === 'quick' ? 320 : 0);
  }
}

async function cinematicRide(
  world: RideWorld,
  vehicle: VehicleHandle,
  overlay: RideOverlay,
  swapScene: () => ArrivalAnchor | undefined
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

  // Where the camera should sit at the start of the ride.
  const seatPos = vehicleWorld.clone();
  seatPos.y = cfg.cameraY;
  seatPos.add(rideForward.clone().multiplyScalar(0.6));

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
  });

  if (!overlay.signal.aborted) {
    setShown(vehicle.group, false);
    overlay.setPhase('riding');
    if (vehicle.kind === 'underground') {
      await playUndergroundRide(world, vehicle, seatPos, rideForward, timing.rideMs, overlay);
    } else {
      await playRoadRide(camera, seatPos, rideForward, rideRight, finalQuat, cfg, timing.rideMs, overlay);
    }
  }

  overlay.setFade(1);
  const anchor = swapScene();
  if (overlay.signal.aborted) return;
  // rebuildScene parks the camera at the node's default view; that is where we step out to.
  const restPos = camera.position.clone();
  const restQuat = camera.quaternion.clone();

  await world.prepare(overlay.signal);
  await tween(overlay.signal, DARK_MS);
  if (overlay.signal.aborted) return;
  overlay.setPhase('arriving');

  if (anchor) {
    await playArrival(camera, anchor, cfg, timing.arriveMs, overlay, restPos, restQuat);
  } else {
    await tween(overlay.signal, DAWN_MS, (t) => overlay.setFade(1 - t));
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

/**
 * Arrival leg: ride in along the arm toward the junction (or climb the station stairs),
 * brake to a stop at the anchor, then step out to eye height at the default view.
 */
async function playArrival(
  camera: THREE.PerspectiveCamera,
  anchor: ArrivalAnchor,
  cfg: RideConfig,
  arriveMs: number,
  overlay: RideOverlay,
  restPos: THREE.Vector3,
  restQuat: THREE.Quaternion
) {
  const forward = anchor.forward.clone().setY(0).normalize();
  const right = new THREE.Vector3(0, 1, 0).cross(forward).normalize();
  const underground = anchor.kind === 'underground';
  if (anchor.hide) setShown(anchor.hide, false);

  const start = anchor.position.clone();
  const end = anchor.position.clone();
  if (underground) {
    start.add(forward.clone().multiplyScalar(-2.8));
    start.y = -0.8;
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
    const e = easeArrive(t);
    const elapsed = (t * arriveMs) / 1000;
    const pos = start.clone().lerp(end, e);
    const swing = THREE.MathUtils.smoothstep(e, 0.55, 1.0);
    pos.add(right.clone().multiplyScalar(laneOffset * (swing - e)));
    let pitch = 0;
    if (underground) {
      pitch = 0.22 * (1 - e);
    } else {
      pos.y += Math.sin(elapsed * cfg.bobHz * Math.PI * 2) * cfg.bobAmp * (1 - e);
      pos.add(right.clone().multiplyScalar(Math.sin(elapsed * cfg.swayHz * Math.PI * 2) * cfg.swayAmp * (1 - e)));
      pitch = -0.05 * Math.max(0, 1 - Math.abs(t - 0.85) / 0.15);
    }
    camera.position.copy(pos);
    camera.quaternion.copy(quatLookAlong(forward, pitch));

    overlay.setFade(1 - Math.min(1, (t * arriveMs) / DAWN_MS));
  });
  overlay.setPhase('alighting');

  const alightFrom = camera.position.clone();
  const alightQuat = camera.quaternion.clone();
  const establish = anchor.establishingShot && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  await tween(overlay.signal, establish ? 1450 : ALIGHT_MS, (t) => {
    const e = ease(t);
    camera.position.lerpVectors(alightFrom, restPos, e);
    const pan = establish ? THREE.MathUtils.smoothstep(t, 0, 0.78) : e;
    camera.quaternion.copy(alightQuat).slerp(restQuat, pan);
    if (anchor.hide && t > 0.35) setShown(anchor.hide, true);
  });
  if (anchor.hide) setShown(anchor.hide, true);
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
  overlay: RideOverlay
) {
  const totalDistance = cfg.speed * (rideMs / 1000);
  await tween(overlay.signal, rideMs, (t) => {
    const distance = totalDistance * easeForward(t);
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

    // Slight forward pitch when accelerating, then settle.
    const pitchKick = -0.04 * Math.max(0, 1 - t * 3); // strongest at t=0, gone by t=0.33
    // Mild roll from sway
    const rollFromSway = -swayX * 0.4;
    const sway = new THREE.Quaternion().setFromEuler(new THREE.Euler(pitchKick, 0, rollFromSway, 'YXZ'));
    camera.quaternion.copy(finalQuat).multiply(sway);

    overlay.setFade(dusk(t, rideMs));
  });
}

async function playUndergroundRide(
  world: RideWorld,
  vehicle: VehicleHandle,
  start: THREE.Vector3,
  forward: THREE.Vector3,
  rideMs: number,
  overlay: RideOverlay
) {
  const { camera, scene } = world;
  const style = vehicle.tunnelStyle ?? TUBE_TUNNEL;
  const steady = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const destination = nodeDisplayName(vehicle.targetNodeId, 'classic');
  const rig = createTunnelRig(style, { start, forward, destination, steady });
  const { fog, background } = scene;
  const { far } = camera;
  const dark = new THREE.Color(style.wall).multiplyScalar(style.train ? 0.3 : 0.7);
  scene.add(rig.group);
  scene.fog = new THREE.Fog(dark, 8, style.train ? 34 : 52);
  scene.background = dark;
  // Nothing past the end of the tunnel can be seen, so the city above need not be drawn.
  camera.far = 120;
  camera.updateProjectionMatrix();
  try {
    await tween(overlay.signal, rideMs, (t) => {
      rig.travel(camera, t);
      overlay.setFade(dusk(t, rideMs));
    });
  } finally {
    scene.remove(rig.group);
    rig.dispose();
    scene.fog = fog;
    scene.background = background;
    camera.far = far;
    camera.updateProjectionMatrix();
  }
}

/** How dark it is outside as one street gives way to the next. */
function dusk(t: number, rideMs: number): number {
  return Math.max(0, 1 - ((1 - t) * rideMs) / DUSK_MS);
}

/** Finish on the last frame even when skipped, restoring the arrival camera and vehicle. */
function tween(signal: AbortSignal, ms: number, onFrame?: (t: number) => void): Promise<void> {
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

function ease(t: number): number {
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
