import * as THREE from 'three';
import { type Footing, STEP_DOWN } from './footing';
import type { VehicleHandle } from './vehicle-kit';

const STEP_UP = 0.3;
const GIRTH = 0.17;
/** Hardly above `STEP_UP`: with a gap between the two one could jump through a rail. */
const CLEARANCE = STEP_UP + 0.005;
/** Anything lower may be touched, or the next steps of a stair would stop people. */
const KNEE = 0.6;
const DUCKS = 0.88;
/** The same as `TALL` in stroll.ts. */
const EYE_HEIGHTS = [1.7, 1.05];

export function createRoomFooting(boxes: readonly THREE.Box3[], lids: readonly THREE.Box3[] = []): Footing {
  const over = ({ min, max }: THREE.Box3, x: number, z: number) => x >= min.x && x <= max.x && z >= min.z && z <= max.z;
  const face = new THREE.Vector3();
  return {
    ready: true,
    survey: () => undefined,
    floorAt(x, z, feet, drop = STEP_DOWN) {
      let floor: number | null = null;
      for (const box of boxes) {
        const top = box.max.y;
        if (top > feet + STEP_UP || top < feet - drop || (floor !== null && top <= floor)) continue;
        if (over(box, x, z)) floor = top;
      }
      return floor;
    },
    crowding(x, z, feet) {
      let sum = 0;
      for (const { min, max } of boxes) {
        if (max.y <= feet + CLEARANCE || min.y >= feet + DUCKS) continue;
        const [dx, dz] = [Math.max(min.x - x, 0, x - max.x), Math.max(min.z - z, 0, z - max.z)];
        const near = Math.hypot(dx, dz);
        const girth = max.y <= feet + KNEE ? 0.01 : GIRTH;
        if (near >= girth) continue;
        const deep = near > 0 ? 0 : Math.min(x - min.x, max.x - x, z - min.z, max.z - z);
        sum += girth - near + deep;
      }
      return sum;
    },
    headroom(x, z, feet, sits = false) {
      let low = Number.POSITIVE_INFINITY;
      for (const box of boxes) if (box.min.y >= feet + DUCKS && box.min.y < low && over(box, x, z)) low = box.min.y;
      for (const { min, max } of sits ? lids : [])
        if (feet >= min.y - STEP_UP && feet < max.y && x >= min.x && x <= max.x && z >= min.z && z <= max.z)
          low = Math.min(low, max.y);
      return low - feet;
    },
    isIndoors: () => true,
    clear(point, girth) {
      for (let again = 0; again < 2; again++)
        for (const box of boxes) {
          const near = box.clampPoint(point, face).distanceTo(point);
          if (near < 1e-6) leave(box, point, girth);
          else if (near < girth)
            point
              .sub(face)
              .multiplyScalar(girth / near)
              .add(face);
        }
    },
  };
}

function leave({ min, max }: THREE.Box3, point: THREE.Vector3, girth: number) {
  let [axis, to, least]: ['x' | 'y' | 'z', number, number] = ['x', point.x, Number.POSITIVE_INFINITY];
  for (const each of ['x', 'y', 'z'] as const)
    for (const side of [min[each] - girth, max[each] + girth]) {
      const far = Math.abs(side - point[each]);
      if (far < least) [axis, to, least] = [each, side, far];
    }
  point[axis] = to;
}

export function standsIn({ group, room }: Pick<VehicleHandle, 'group' | 'room'>, eyes: THREE.Vector3): boolean {
  if (!room) return false;
  group.updateWorldMatrix(true, false);
  const { x, y, z } = group.worldToLocal(eyes.clone());
  if (!room.bounds.containsPoint(new THREE.Vector3(x, y, z))) return false;
  const inside = createRoomFooting([...room.solids, ...(room.gates ?? [])], room.seats);
  return EYE_HEIGHTS.some((height) => {
    const floor = inside.floorAt(x, z, y - height);
    return floor !== null && inside.crowding(x, z, floor) === 0;
  });
}

export function isShutIn(vehicle: Pick<VehicleHandle, 'group' | 'room' | 'entrance'>, eyes: THREE.Vector3): boolean {
  const { entrance, group } = vehicle;
  return standsIn(vehicle, eyes) || (entrance?.roof?.containsPoint(group.worldToLocal(eyes.clone())) ?? false);
}

export interface Indoors {
  owner: THREE.Object3D;
  bounds: THREE.Box3;
  footing: Footing;
}

export function withRooms(street: Footing, rooms: readonly Indoors[]): Footing {
  const ways = rooms.map((room) => {
    room.owner.updateWorldMatrix(true, false);
    return { ...room, inward: room.owner.matrixWorld.clone().invert(), base: room.owner.matrixWorld.elements[13] };
  });
  const spot = new THREE.Vector3();
  function indoors(x: number, z: number, feet: number) {
    for (const way of ways) {
      spot.set(x, feet, z).applyMatrix4(way.inward);
      const { min, max } = way.bounds;
      if (spot.x < min.x || spot.x > max.x || spot.z < min.z || spot.z > max.z) continue;
      if (spot.y >= min.y && spot.y <= max.y) return way;
    }
    return null;
  }
  return {
    get ready() {
      return street.ready;
    },
    survey: street.survey,
    floorAt(x, z, feet, drop) {
      const room = indoors(x, z, feet);
      if (!room) return street.floorAt(x, z, feet, drop);
      const floor = room.footing.floorAt(spot.x, spot.z, spot.y, drop);
      return floor === null ? null : floor + room.base;
    },
    crowding(x, z, feet, tall) {
      const room = indoors(x, z, feet);
      return room ? room.footing.crowding(spot.x, spot.z, spot.y, tall) : street.crowding(x, z, feet, tall);
    },
    headroom(x, z, feet, sits) {
      const room = indoors(x, z, feet);
      return room ? room.footing.headroom(spot.x, spot.z, spot.y, sits) : street.headroom(x, z, feet, sits);
    },
    clear(point, girth) {
      const room = indoors(point.x, point.z, point.y);
      if (!room?.footing.clear) return;
      room.footing.clear(spot, girth);
      point.copy(room.owner.localToWorld(spot));
    },
    mayLand: (x, z, floor) => (indoors(x, z, floor) ? undefined : street.mayLand?.(x, z, floor)),
    isIndoors: (x, z, feet) => indoors(x, z, feet) !== null,
  };
}
