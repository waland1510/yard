import * as THREE from 'three';
import type { VehicleHandle } from './vehicle-kit';

export interface Lane {
  driven: readonly VehicleHandle[];
  fixed: readonly VehicleHandle[];
}

const LOWERED = { from: 0.3, to: 2 };
const LANE = 1;

export const canDrive = ({ chassis, room }: VehicleHandle) => chassis !== undefined && room?.gait !== 'cycle';

export function othersInLane(vehicle: VehicleHandle, parked: readonly VehicleHandle[], side: 1 | -1): Lane {
  const { position, quaternion } = vehicle.group;
  const { x: sin, z: cos } = vehicle.rideForwardLocal.clone().applyQuaternion(quaternion);
  const inLane = parked.filter((each) => {
    if (each === vehicle || each.kind === 'river') return false;
    const [dx, dz] = [each.group.position.x - position.x, each.group.position.z - position.z];
    return (dx * sin + dz * cos) * side > 1 && Math.abs(dx * cos - dz * sin) < LANE;
  });
  return { driven: inLane.filter(canDrive), fixed: inLane.filter((each) => !canDrive(each)) };
}

export function lowering(each: VehicleHandle): (apart: number) => void {
  const { position } = each.group;
  const [level, deep] = [position.y, hullOf(each).max.y + 0.2];
  return (apart) => {
    position.y = level - deep * (1 - THREE.MathUtils.smoothstep(apart, LOWERED.from, LOWERED.to));
  };
}

export function hullOf({ group, hitMesh, room }: VehicleHandle): THREE.Box3 {
  const { geometry } = hitMesh;
  if (!geometry.boundingBox) geometry.computeBoundingBox();
  group.updateWorldMatrix(true, true);
  const place = group.matrixWorld.clone().invert().multiply(hitMesh.matrixWorld);
  const hull = (geometry.boundingBox ?? new THREE.Box3()).clone().applyMatrix4(place);
  return room ? hull.union(room.bounds) : hull;
}

const GAP_BEHIND = 0.6;
export const tailOf = (vehicle: VehicleHandle) => GAP_BEHIND - hullOf(vehicle).min.z;
export const noseOf = (vehicle: VehicleHandle) => hullOf(vehicle).max.z;
export const distance = (one: VehicleHandle, other: VehicleHandle) =>
  Math.hypot(one.group.position.x - other.group.position.x, one.group.position.z - other.group.position.z);
