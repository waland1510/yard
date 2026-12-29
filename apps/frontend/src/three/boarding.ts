import * as THREE from 'three';
import { ease, tween } from './ride';
import { isInside } from './vehicle-kit';
import type { VehicleHandle } from './vehicles';

const DOOR_HEIGHT = 1.6;
const PAVEMENT_SIDE = 1;
const PACE = { street: 8, step: 4 };
const TIME = { street: [220, 900], step: [380, 1500], door: 340 } as const;

export async function stepInside(
  camera: THREE.PerspectiveCamera,
  vehicle: VehicleHandle,
  signal: AbortSignal
): Promise<void> {
  const { entrance, group } = vehicle;
  if (!entrance) return;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // With reduced motion too, a ride on foot has to start from inside the vehicle.
  if (still && !vehicle.room && !vehicle.travel) return;
  group.updateWorldMatrix(true, false);
  const from = group.worldToLocal(camera.position.clone());
  const inWorld = (points: readonly THREE.Vector3[]) => points.map((point) => group.localToWorld(point.clone()));
  const within = inWorld(entrance.inside(from));
  const seat = within[within.length - 1];
  const ahead = vehicle.rideForwardLocal.clone().applyQuaternion(group.quaternion);
  if (still) {
    camera.position.copy(seat);
    camera.quaternion.copy(gaze(ahead));
    return;
  }

  if (!isInside(vehicle, camera.position)) {
    const way = inWorld(entrance.way(from));
    await walk(camera, way, seat.clone().sub(way[way.length - 1]), PACE.street, TIME.street, signal);
    const swing = entrance.open?.(from);
    if (swing) await tween(signal, TIME.door, (t) => swing(ease(t)));
  } else {
    within.splice(0, within.length - 1);
  }
  await walk(camera, within, ahead, PACE.step, TIME.step, signal);
}

export function entryOf({ group, entrance }: VehicleHandle, from: THREE.Vector3): THREE.Vector3 {
  group.updateWorldMatrix(true, false);
  const door = entrance?.way(group.worldToLocal(from.clone())).at(-1);
  return group.localToWorld(door ?? new THREE.Vector3(0, DOOR_HEIGHT, 0));
}

/** After a ride only the door on the pavement's side stands open. */
export function exitOf(vehicle: VehicleHandle): THREE.Vector3 {
  vehicle.group.updateWorldMatrix(true, false);
  return entryOf(vehicle, vehicle.group.localToWorld(new THREE.Vector3(PAVEMENT_SIDE, DOOR_HEIGHT, 0)));
}

function gaze(facing: THREE.Vector3) {
  const look = new THREE.Matrix4().lookAt(new THREE.Vector3(), facing, new THREE.Vector3(0, 1, 0));
  return new THREE.Quaternion().setFromRotationMatrix(look);
}

function walk(
  camera: THREE.PerspectiveCamera,
  through: readonly THREE.Vector3[],
  facing: THREE.Vector3,
  pace: number,
  [shortest, longest]: readonly [number, number],
  signal: AbortSignal
): Promise<void> {
  const path = new THREE.CatmullRomCurve3([camera.position.clone(), ...through], false, 'centripetal');
  const before = camera.quaternion.clone();
  const after = gaze(facing);
  const ms = THREE.MathUtils.clamp((path.getLength() / pace) * 1000, shortest, longest);
  return tween(signal, ms, (t) => {
    const done = THREE.MathUtils.smoothstep(t, 0, 1);
    path.getPointAt(done, camera.position);
    camera.quaternion.slerpQuaternions(before, after, done);
  });
}
