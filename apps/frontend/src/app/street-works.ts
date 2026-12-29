import * as THREE from 'three';
import { landmarkScene } from '../core/map-data';
import type { TimeOfYear } from '../core/seasons';
import type { ThemeName } from '../core/theme-registry';
import type { Look as Wardrobe } from '../core/wardrobe';
import { type Connection, getActiveDirections, getConnections, getRiverDirections } from '../game/connections';
import { createFooting, type Footing, solidBlocks } from '../three/footing';
import type { Steps } from '../three/in-turns';
import {
  BUILDING_LINE,
  DIRECTION_FORWARD,
  type Direction,
  type IntersectionBuild,
  quadrantAt,
  raiseIntersection,
} from '../three/intersection';
import type { LandmarkStaging } from '../three/landmarks';
import { mergeStatic } from '../three/merge-static';
import { isShared } from '../three/mesh-flags';
import type { QualityTier } from '../three/post-processing';
import { createRoomFooting, withRooms } from '../three/room-footing';
import type { Look } from '../three/step-out';
import { CORDON } from '../three/street-cordon';
import { type Company, companyOf } from '../three/throng';
import { createVehicle } from '../three/vehicle-factory';
import { roofOf } from '../three/vehicle-kit';
import { addEveningDetails, STATION_FOOTPRINT, type VehicleHandle, type VehicleKind } from '../three/vehicles';
import { landmarkStaging } from '../three/worlds';

export interface StreetOrder {
  nodeId: number;
  theme: ThemeName;
  quality: QualityTier;
  river: boolean;
  time: TimeOfYear | null;
  styles: Wardrobe['vehicles'];
}

export interface Street {
  readonly order: StreetOrder;
  readonly group: THREE.Group;
  readonly vehicles: readonly VehicleHandle[];
  readonly berths: IntersectionBuild['berths'];
  readonly view: Look;
  readonly landmark: Look | undefined;
  tick: IntersectionBuild['tick'];
  readonly company: Company;
  ground: () => Footing;
  roofs: () => THREE.Box3[];
  /** Whoever keeps a vehicle has to `scrap` it, or it stays in the scene for good. */
  dispose: (kept?: VehicleHandle) => void;
}

const STOP_PRECEDENCE: Record<VehicleKind, number> = { underground: 4, river: 3, bus: 2, taxi: 1 };
const LIVELY: Partial<Record<ThemeName, (kind: VehicleKind) => boolean>> = {
  'harry-potter': (kind) => kind !== 'bus',
  'hunger-games': (kind) => kind !== 'underground',
  toronto: (kind) => kind === 'river',
};

export function* raiseStreet(
  scene: THREE.Scene,
  order: StreetOrder,
  { hidden = false }: { hidden?: boolean } = {}
): Steps<Street> {
  const { nodeId, theme, quality, river, time, styles } = order;
  const group = new THREE.Group();
  group.name = `street-${nodeId}`;
  const connections = getConnections(nodeId, river);
  const stops: Partial<Record<Direction, VehicleKind>> = {};
  for (const { direction, kind } of connections) {
    const current = stops[direction];
    if (!current || STOP_PRECEDENCE[kind] > STOP_PRECEDENCE[current]) stops[direction] = kind;
  }
  const landmark = landmarkScene(nodeId);
  const staging = landmark ? landmarkStaging(landmark, theme) : null;
  const stations = planStations(connections, staging?.stationSides);
  const built = yield* raiseIntersection(
    group,
    nodeId,
    getActiveDirections(nodeId, river),
    river ? getRiverDirections(nodeId) : new Set<Direction>(),
    stops,
    [...stations.values()].map(({ position }) => position),
    landmark,
    { theme, quality, life: true, parked: connections.length, time }
  );
  // Must run before the vehicles are added: whoever sits in one is in nobody's way.
  const company = companyOf(group);
  yield;

  const vehicles: VehicleHandle[] = [];
  for (const connection of connections) {
    const { kind, direction, slotIndex, targetNodeId } = connection;
    const vehicle = createVehicle(kind, targetNodeId, theme, styles[kind], quality);
    const station = stations.get(connection);
    if (station) {
      vehicle.group.position.copy(station.position);
      vehicle.group.rotation.y = station.yaw;
    } else {
      const slot = staging?.swapLanes === direction ? slotIndex ^ 1 : slotIndex;
      const berth = kind === 'river' ? built.berths[direction] : undefined;
      placeVehicle(vehicle, berth ?? built.exitAnchors[direction], direction, slot);
      if (staging?.plate && kind === 'bus') vehicle.group.position.addScaledVector(DIRECTION_FORWARD[direction], 3);
      addEveningDetails(vehicle, staging?.plate);
    }
    if (!LIVELY[theme]?.(kind)) mergeStatic(vehicle.group, (mesh) => mesh === vehicle.hitMesh);
    group.add(vehicle.group);
    vehicles.push(vehicle);
    yield;
  }
  built.cordon?.watch(vehicles.map((vehicle) => vehicle.group));
  group.visible = !hidden;
  scene.add(group);
  group.updateMatrixWorld(true);

  return {
    order,
    group,
    vehicles,
    berths: built.berths,
    view: staging?.view ?? { yaw: spawnYaw(connections), pitch: 0 },
    landmark: staging?.view,
    tick: built.tick,
    company,
    ground() {
      const reach = Math.max(CORDON + 1, staging?.reach ?? 0);
      const ground = walkable(group, vehicles, built.cordon?.solids ?? [], reach);
      company.learn(ground);
      return ground;
    },
    roofs: () => vehicles.flatMap(roofOf),
    dispose(kept) {
      if (kept) scene.attach(kept.group);
      scene.remove(group);
      built.dispose();
      for (const vehicle of vehicles) if (vehicle !== kept) scrap(vehicle);
    },
  };
}

export function scrap({ group }: VehicleHandle) {
  group.removeFromParent();
  group.traverse((part) => {
    const { geometry, material } = part as THREE.Mesh;
    if (geometry && !isShared(geometry)) geometry.dispose();
    for (const each of material ? [material].flat() : []) each.dispose();
  });
}

function walkable(
  street: THREE.Object3D,
  vehicles: readonly VehicleHandle[],
  barriers: readonly THREE.Mesh[],
  reach: number
): Footing {
  const solids = vehicles.flatMap(({ group, hitMesh, entrance }) =>
    entrance?.solids ? solidBlocks(group, entrance.solids) : [hitMesh]
  );
  const hollow = vehicles.filter(({ entrance }) => entrance?.solids).map(({ group }) => group);
  return withRooms(
    createFooting(street, [...solids, ...barriers], reach, hollow),
    vehicles.flatMap(({ group, room }) =>
      room
        ? [
            {
              owner: group,
              bounds: room.bounds,
              footing: createRoomFooting([...room.solids, ...(room.apron ?? [])], room.seats),
            },
          ]
        : []
    )
  );
}

function placeVehicle(handle: VehicleHandle, anchor: THREE.Vector3, dir: Direction, slotIndex: number) {
  if (handle.kind === 'river') {
    handle.group.position.copy(anchor);
    let yaw = 0;
    switch (dir) {
      case 'north':
        yaw = Math.PI;
        break;
      case 'south':
        yaw = 0;
        break;
      case 'east':
        yaw = Math.PI / 2;
        break;
      case 'west':
        yaw = -Math.PI / 2;
        break;
    }
    handle.group.rotation.y = yaw;
    return;
  }

  const LANE_OFFSET = 2.4;
  const ROW_DEPTH = 9;
  const ROW_BASE = 4;
  const row = Math.floor(slotIndex / 2);
  const lane = slotIndex % 2 === 0 ? 1 : -1;

  const forward = directionVector(dir);
  const right = lateralVector(dir);
  const centerline = centerlineFromAnchor(anchor, dir);
  const pos = centerline.clone();
  pos.add(forward.clone().multiplyScalar(ROW_BASE + row * ROW_DEPTH));
  pos.add(right.clone().multiplyScalar(lane * LANE_OFFSET));
  handle.group.position.copy(pos);

  handle.group.rotation.y = Math.atan2(forward.x, forward.z);
}

interface StationPlacement {
  position: THREE.Vector3;
  yaw: number;
}

export function planStations(
  connections: readonly Connection[],
  stationSides?: LandmarkStaging['stationSides']
): Map<Connection, StationPlacement> {
  const FRONT_SETBACK = 0.3;
  const CORNER_GAP = 0.5;
  /** Must stay too narrow for anybody to get in between two stations. */
  const HOUSE_GAP = 0.3;
  const { width, depth } = STATION_FOOTPRINT;
  const plan = new Map<Connection, StationPlacement>();
  const taken = new Set<string>();
  const built = new Map<string, number>();
  for (const conn of connections) {
    if (conn.kind !== 'underground') continue;
    const forward = directionVector(conn.direction);
    const right = lateralVector(conn.direction);
    const preferred = conn.slotIndex % 2 === 0 ? 1 : -1;
    const fixed = stationSides?.[conn.direction];
    const sides = fixed ? [fixed] : [preferred, -preferred];
    let chosen: { side: number; row: number } | null = null;
    for (let row = 0; !chosen; row++) {
      for (const side of sides) {
        const quadrant = quadrantAt(forward.x + right.x * side, forward.z + right.z * side);
        const key = row === 0 ? quadrant : `${conn.direction}:${side}:${row}`;
        if (taken.has(key)) continue;
        taken.add(key);
        chosen = { side, row };
        break;
      }
    }
    const row = `${conn.direction}:${chosen.side}`;
    const last = built.get(row) ?? BUILDING_LINE + FRONT_SETBACK + depth;
    const from = chosen.row === 0 ? BUILDING_LINE + CORNER_GAP : last + HOUSE_GAP;
    built.set(row, from + width);
    const along = from + width / 2;
    const position = forward
      .clone()
      .multiplyScalar(along)
      .add(right.clone().multiplyScalar(chosen.side * (BUILDING_LINE + FRONT_SETBACK)));
    const facing = right.clone().multiplyScalar(-chosen.side);
    plan.set(conn, { position, yaw: Math.atan2(facing.x, facing.z) });
  }
  return plan;
}

function centerlineFromAnchor(anchor: THREE.Vector3, dir: Direction): THREE.Vector3 {
  switch (dir) {
    case 'north':
    case 'south':
      return new THREE.Vector3(0, anchor.y, anchor.z);
    case 'east':
    case 'west':
      return new THREE.Vector3(anchor.x, anchor.y, 0);
  }
}

const DIRECTION_YAW: Record<Direction, number> = {
  north: 0,
  east: -Math.PI / 2,
  south: Math.PI,
  west: Math.PI / 2,
};

function spawnYaw(connections: Connection[]): number {
  const counts: Record<Direction, number> = { north: 0, east: 0, south: 0, west: 0 };
  for (const c of connections) counts[c.direction] += c.kind === 'river' ? 0.5 : 1;
  let best: Direction = 'north';
  for (const dir of ['north', 'east', 'south', 'west'] as const) {
    if (counts[dir] > counts[best]) best = dir;
  }
  return DIRECTION_YAW[best];
}

function directionVector(dir: Direction): THREE.Vector3 {
  switch (dir) {
    case 'north':
      return new THREE.Vector3(0, 0, -1);
    case 'south':
      return new THREE.Vector3(0, 0, 1);
    case 'east':
      return new THREE.Vector3(1, 0, 0);
    case 'west':
      return new THREE.Vector3(-1, 0, 0);
  }
}

function lateralVector(dir: Direction): THREE.Vector3 {
  switch (dir) {
    case 'north':
    case 'south':
      return new THREE.Vector3(1, 0, 0);
    case 'east':
    case 'west':
      return new THREE.Vector3(0, 0, 1);
  }
}
