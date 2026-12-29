import * as THREE from 'three';
import type { Footing } from './footing';
import type { VehicleHandle } from './vehicle-kit';

const EYE = 1.7;
const ELBOW_ROOM = 0.7;
const DOORWAY = 1;
const SEARCH = { step: 0.2, farthest: 8 };
const LANDMARK_AT = 45;
const OVER_THE_ROOF = 3;
const VIEW = { step: 0.2, far: 6, open: 5, turns: [-0.4, -0.2, 0, 0.2, 0.4] };
const HEADINGS = Array.from({ length: 16 }, (_, i) => Math.ceil(i / 2) * (i % 2 ? 1 : -1) * (Math.PI / 8));

export interface Look {
  yaw: number;
  pitch: number;
}

export interface Standing extends Look {
  position: THREE.Vector3;
}

export function stepOut(vehicle: VehicleHandle, footing: Footing | null, view?: Look): Standing {
  const position = freeNear(doorstep(vehicle), footing);
  const landmark = view ? [along(towards(view).sub(position))] : [];
  const crossing = along(new THREE.Vector3(-position.x, 0, -position.z));
  const hull = new THREE.Box3().setFromObject(vehicle.hitMesh);
  if (!footing?.ready) {
    const [seen = crossing] = landmark.filter((look) => !hides(hull, position, look));
    return { position, ...seen };
  }
  const looks = [
    ...landmark.filter((look) => !isLow(hull) || !hides(hull, position, look)),
    ...HEADINGS.map((turn) => ({ yaw: crossing.yaw + turn, pitch: 0 })),
  ];
  const room = looks.map((look) => metresAhead(position, look, footing, hull));
  const open = room.findIndex((metres) => metres >= VIEW.open);
  return { position, ...looks[open < 0 ? room.indexOf(Math.max(...room)) : open] };
}

const along = ({ x, y, z }: THREE.Vector3): Look => ({
  yaw: Math.atan2(-x, -z),
  pitch: Math.atan2(y, Math.hypot(x, z)),
});

const wayOf = (yaw: number, pitch: number) =>
  new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ'));

const isLow = (hull: THREE.Box3) => hull.max.y < OVER_THE_ROOF;

function hides(hull: THREE.Box3, from: THREE.Vector3, { yaw, pitch }: Look): boolean {
  const way = wayOf(yaw, pitch);
  if (!new THREE.Ray(from, way).intersectsBox(hull)) return false;
  if (!isLow(hull)) return true;
  const beyond = way.clone().multiplyScalar(VIEW.far).add(from);
  const wayOut = new THREE.Ray(beyond, way.negate()).intersectBox(hull, new THREE.Vector3());
  return wayOut !== null && wayOut.y < hull.max.y - 0.001;
}

function metresAhead(from: THREE.Vector3, { yaw, pitch }: Look, footing: Footing, hull: THREE.Box3): number {
  const isInARoom = ({ x, y, z }: THREE.Vector3) => footing.isIndoors?.(x, z, y - EYE) ?? false;
  const outside = !isInARoom(from);
  const room = (turn: number) => {
    const way = wayOf(yaw + turn, pitch);
    for (let far = VIEW.step; far < VIEW.far; far += VIEW.step) {
      const at = way.clone().multiplyScalar(far).add(from);
      const beside = hull.distanceToPoint(at) < ELBOW_ROOM;
      if (beside && isLow(hull)) continue;
      if (far > DOORWAY && hull.containsPoint(at)) return far;
      if (outside && isInARoom(at)) return far;
      if (footing.headroom(at.x, at.z, at.y - 1) < 1 + VIEW.step) return far;
    }
    return VIEW.far;
  };
  return VIEW.turns.reduce((sum, turn) => sum + room(turn), 0) / VIEW.turns.length;
}

const towards = ({ yaw, pitch }: Look) =>
  wayOf(yaw, pitch)
    .multiplyScalar(LANDMARK_AT)
    .add(new THREE.Vector3(0, EYE, 0));

function doorstep({ group, hitMesh, kind, entrance, rideForwardLocal }: VehicleHandle): THREE.Vector3 {
  group.updateWorldMatrix(true, true);
  const crossing = group.worldToLocal(new THREE.Vector3(0, EYE, 0));
  const kerb = crossing.x > 0 ? -1 : 1;
  const door = entrance?.way(crossing.clone().setX(Math.abs(crossing.x) * kerb)).at(-1);
  if (door) return group.localToWorld(door);

  const { geometry, matrix } = hitMesh;
  if (!geometry.boundingBox) geometry.computeBoundingBox();
  const hull = (geometry.boundingBox ?? new THREE.Box3()).clone().applyMatrix4(matrix);
  const onRoad = kind === 'taxi' || kind === 'bus';
  const way = onRoad ? new THREE.Vector3(kerb, 0, 0) : rideForwardLocal.clone().negate();
  const reach = hull
    .getSize(new THREE.Vector3())
    .multiplyScalar(0.5)
    .dot(new THREE.Vector3(...way.toArray().map(Math.abs)));
  const spot = hull.getCenter(new THREE.Vector3()).addScaledVector(way, reach + ELBOW_ROOM);
  return group.localToWorld(spot).setY(EYE);
}

function freeNear(at: THREE.Vector3, footing: Footing | null): THREE.Vector3 {
  if (!footing?.ready) return at;
  for (let radius = 0; radius <= SEARCH.farthest; radius += SEARCH.step) {
    const places = Math.max(1, Math.ceil((radius * Math.PI * 2) / SEARCH.step));
    for (let i = 0; i < places; i++) {
      const angle = (i / places) * Math.PI * 2;
      const [x, z] = [at.x + Math.cos(angle) * radius, at.z + Math.sin(angle) * radius];
      const floor = footing.floorAt(x, z, 0);
      if (floor !== null && footing.crowding(x, z, floor) === 0) return new THREE.Vector3(x, floor + EYE, z);
    }
  }
  return at;
}
