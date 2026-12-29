// @vitest-environment jsdom
import * as THREE from 'three';
import { allNodes, landmarkScene } from '../core/map-data';
import { getConnections } from '../game/connections';
import { installFakeCanvas } from '../test/fake-canvas';
import { installMatchMedia } from '../test/match-media';
import { shakes } from '../test/on-foot';
import { CloseUp } from '../three/close-up';
import { atOnce } from '../three/in-turns';
import { mergeStatic } from '../three/merge-static';
import { isShared } from '../three/mesh-flags';
import { makeRng } from '../three/rng';
import { STATION_FOOTPRINT } from '../three/station-house';
import { raiseTubeRig } from '../three/tube-rig';
import { TUBE_TUNNEL } from '../three/tunnel';
import { createVehicle } from '../three/vehicle-factory';
import { roofOf } from '../three/vehicle-kit';
import { landmarkStaging, loadWorld } from '../three/worlds';
import { planStations, raiseStreet, type StreetOrder, scrap } from './street-works';

const FERRY_STOP = 157;
const styles = { taxi: 'standard', bus: 'standard', underground: 'standard', river: 'standard' } as const;
const ORDER: StreetOrder = { nodeId: 46, theme: 'classic', quality: 'low', river: false, time: null, styles };

beforeAll(() => {
  installMatchMedia();
  installFakeCanvas();
});

function raised(change: Partial<StreetOrder> = {}, hidden = false) {
  const scene = new THREE.Scene();
  const street = atOnce(raiseStreet(scene, { ...ORDER, ...change }, { hidden }));
  return { scene, street };
}

it('street_raised_hasOneVehicleForEveryWayOn', () => {
  const { street } = raised();
  const vehicles = street.vehicles.map(({ kind, targetNodeId }) => `${kind} ${targetNodeId}`).sort();
  expect(vehicles).toEqual(
    getConnections(ORDER.nodeId, false)
      .map(({ kind, targetNodeId }) => `${kind} ${targetNodeId}`)
      .sort()
  );
});

it('scrap_aStationAfterARideOnTheTube_freesTheFurnitureOfItsHall', () => {
  const shapesOf = (group: THREE.Object3D) => {
    const shapes = new Set<THREE.BufferGeometry>();
    group.traverse((part) => {
      if (part instanceof CloseUp) part.ready();
      if (part instanceof THREE.Mesh) shapes.add(part.geometry);
    });
    return shapes;
  };
  const inTheTunnel = shapesOf(atOnce(raiseTubeRig(TUBE_TUNNEL, true, false)).root);
  const station = createVehicle('underground', 13, 'classic');
  const own = [...shapesOf(station.group)].filter((shape) => !inTheTunnel.has(shape));
  const freed = new Set<THREE.BufferGeometry>();
  for (const shape of own) shape.addEventListener('dispose', () => freed.add(shape));
  scrap(station);
  expect(own.length).toBeGreaterThan(5);
  expect(freed.size).toBe(own.length);
});

it('street_raisedHidden_isInTheSceneButNotSeen', () => {
  const { scene, street } = raised({}, true);
  expect(scene.children).toEqual([street.group]);
  expect(street.group.visible).toBe(false);
});

it('street_raisedStepByStep_neverStopsThePictureForLong', () => {
  const steps = raiseStreet(new THREE.Scene(), ORDER);
  let pauses = 0;
  while (!steps.next().done) pauses += 1;
  expect(pauses).toBeGreaterThan(getConnections(ORDER.nodeId, false).length + 2);
});

it.each([46, 13, 67, 79, 89, 111, 153])('street_%i_vehiclesStandClearOfEachOther', (nodeId) => {
  const { street } = raised({ nodeId });
  const hulls = street.vehicles.map(({ hitMesh }) => new THREE.Box3().setFromObject(hitMesh).expandByScalar(-0.2));
  for (const [i, hull] of hulls.entries())
    for (const other of hulls.slice(i + 1)) expect(hull.intersectsBox(other)).toBe(false);
});

it('street_pushedAgainstWhateverIsInTheWay_neverShakesThePicture', () => {
  const ground = raised().street.ground();
  while (!ground.ready) ground.survey(1000);
  const rng = makeRng(ORDER.nodeId * 77 + 5);
  const within = (metres: number) => (rng() - 0.5) * metres;
  for (let i = 0; i < 160; i++) {
    const [x, z] = rng() < 0.5 ? [within(76), within(15)] : [within(15), within(76)];
    const floor = ground.floorAt(x, z, 0);
    if (floor === null || ground.crowding(x, z, floor) > 0) continue;
    const yaw = rng() * Math.PI * 2;
    expect(shakes(ground, new THREE.Vector3(x, floor + 1.7, z), yaw), `${x} ${z} ${yaw}`).toBeLessThan(3);
  }
});

it('street_onlyWhoMayTakeTheFerry_seesOne', () => {
  const kinds = (river: boolean) =>
    new Set(raised({ nodeId: FERRY_STOP, river }).street.vehicles.map(({ kind }) => kind));
  expect(kinds(false).has('river')).toBe(false);
  expect(kinds(true).has('river')).toBe(true);
});

it('street_takenDownWithAPassengerInTheBus_leavesTheBusWhereItIs', () => {
  const { scene, street } = raised();
  const bus = street.vehicles.find(({ kind }) => kind === 'bus');
  const others = street.vehicles.filter((vehicle) => vehicle !== bus);
  const at = bus?.group.getWorldPosition(new THREE.Vector3());
  street.dispose(bus);
  expect(scene.children).toEqual([bus?.group]);
  expect(bus?.group.getWorldPosition(new THREE.Vector3())).toEqual(at);
  expect(others.every(({ group }) => group.parent === null)).toBe(true);
});

it('street_takenDown_leavesNothing', () => {
  const { scene, street } = raised();
  const parts: THREE.Mesh[] = [];
  street.group.traverse((part) => {
    if (part instanceof THREE.Mesh && !isShared(part.geometry)) parts.push(part);
  });
  const released = new Set<THREE.BufferGeometry>();
  for (const { geometry } of parts) geometry.addEventListener('dispose', () => released.add(geometry));
  street.dispose();
  expect(scene.children).toHaveLength(0);
  expect(parts.filter(({ geometry }) => !released.has(geometry)).map(({ name, uuid }) => name || uuid)).toEqual([]);
});

it('street_ofLondon_keepsTheSnowOutOfItsBuses', () => {
  const { street } = raised();
  const bus = street.vehicles.find(({ kind }) => kind === 'bus');
  expect(bus).toBeDefined();
  if (!bus) return;
  const [roof] = roofOf(bus);
  expect(roof.containsPoint(bus.group.localToWorld(new THREE.Vector3(0, 2, 0)))).toBe(true);
  expect(street.roofs()).toContainEqual(roof);
});

it('street_ground_leadsIntoTheBus', () => {
  const { street } = raised();
  const bus = street.vehicles.find(({ kind }) => kind === 'bus');
  const footing = street.ground();
  while (!footing.ready) footing.survey(50);
  const aisle = bus?.group.localToWorld(new THREE.Vector3(0, 0, -1)) ?? new THREE.Vector3();
  const floor = footing.floorAt(aisle.x, aisle.z, 0.5);
  expect(floor).toBeGreaterThan(0.2);
  expect(footing.crowding(aisle.x, aisle.z, floor ?? 0)).toBe(0);
});

it('street_vehiclesThatNeverStandStill_stayMovable', async () => {
  await Promise.all([loadWorld('harry-potter'), loadWorld('hunger-games')]);
  const merged = (theme: StreetOrder['theme'], kind: string) => {
    const { street } = raised({ theme, nodeId: FERRY_STOP, river: true });
    const vehicle = street.vehicles.find((each) => each.kind === kind);
    if (!vehicle) throw new Error(`no ${kind}`);
    let before = 0;
    vehicle.group.traverse((part) => {
      if (part instanceof THREE.Mesh) before += 1;
    });
    mergeStatic(vehicle.group, (mesh) => mesh === vehicle.hitMesh);
    let after = 0;
    vehicle.group.traverse((part) => {
      if (part instanceof THREE.Mesh) after += 1;
    });
    return before === after;
  };
  expect(merged('classic', 'river')).toBe(true);
  expect(merged('harry-potter', 'taxi')).toBe(false);
  expect(merged('hunger-games', 'river')).toBe(false);
});

const NO_WAY_THROUGH = 0.32;
const PLOT = new THREE.Box3(
  new THREE.Vector3(-STATION_FOOTPRINT.width / 2, 0, -STATION_FOOTPRINT.depth),
  new THREE.Vector3(STATION_FOOTPRINT.width / 2, 1, 0)
);

const between = (a: THREE.Box3, b: THREE.Box3) =>
  Math.hypot(Math.max(0, a.min.x - b.max.x, b.min.x - a.max.x), Math.max(0, a.min.z - b.max.z, b.min.z - a.max.z));

it('stations_onTheSameCornerOfAnyStop_standWallToWall', () => {
  const apart: string[] = [];
  let pairs = 0;
  for (const { id } of allNodes()) {
    const landmark = landmarkScene(id);
    const sides = landmark ? landmarkStaging(landmark, 'classic').stationSides : undefined;
    const corners = new Map<string, THREE.Box3[]>();
    for (const { position, yaw } of planStations(getConnections(id, true), sides).values()) {
      const plot = PLOT.clone().applyMatrix4(new THREE.Matrix4().makeRotationY(yaw).setPosition(position));
      const corner = `${position.x > 0} ${position.z > 0}`;
      corners.set(corner, [...(corners.get(corner) ?? []), plot]);
    }
    for (const plots of corners.values())
      for (const plot of plots.length > 1 ? plots : []) {
        pairs += 1;
        const nearest = Math.min(...plots.filter((other) => other !== plot).map((other) => between(plot, other)));
        if (nearest < 0.01 || nearest > NO_WAY_THROUGH) apart.push(`stop ${id}: ${nearest.toFixed(2)} m`);
      }
  }
  expect(pairs).toBeGreaterThan(4);
  expect(apart).toEqual([]);
});

const HALL = new THREE.Box3(
  new THREE.Vector3(0.2 - STATION_FOOTPRINT.width / 2, 0.4, 0.2 - STATION_FOOTPRINT.depth),
  new THREE.Vector3(STATION_FOOTPRINT.width / 2 - 0.2, 2.7, -0.2)
);

function intruders(root: THREE.Object3D, owner: THREE.Object3D, box: THREE.Box3): string[] {
  const inward = owner.matrixWorld.clone().invert();
  const place = new THREE.Matrix4();
  const own = new THREE.Matrix4();
  const triangle = new THREE.Triangle();
  const corners = [triangle.a, triangle.b, triangle.c];
  const bounds = new THREE.Box3();
  const found = new Set<string>();
  root.traverse((part) => {
    if (!(part instanceof THREE.Mesh)) return;
    const copies = part instanceof THREE.InstancedMesh ? part : null;
    if (copies?.instanceMatrix.usage === THREE.DynamicDrawUsage) return;
    const { position } = part.geometry.attributes;
    const index = part.geometry.index;
    part.geometry.computeBoundingBox();
    for (let copy = 0; copy < (copies?.count ?? 1); copy++) {
      place.multiplyMatrices(inward, part.matrixWorld);
      if (copies) {
        copies.getMatrixAt(copy, own);
        place.multiply(own);
      }
      if (!bounds.copy(part.geometry.boundingBox).applyMatrix4(place).intersectsBox(box)) continue;
      for (let i = 0; i < (index?.count ?? position.count); i += 3) {
        for (const [k, corner] of corners.entries())
          corner.fromBufferAttribute(position, index?.getX(i + k) ?? i + k).applyMatrix4(place);
        if (bounds.setFromPoints(corners).intersectsBox(box) && box.intersectsTriangle(triangle)) found.add(part.name);
      }
    }
  });
  return [...found];
}

const STATIONS = allNodes()
  .map(({ id }) => id)
  .filter((id) => landmarkScene(id) && getConnections(id, false).some(({ kind }) => kind === 'underground'));

it.each(STATIONS)('street_stationBesideTheLandmarkOfStop%i_hasItsPlotToItself', (nodeId) => {
  const { street } = raised({ nodeId, quality: 'high' });
  const stations = street.vehicles.filter(({ kind }) => kind === 'underground').map(({ group }) => group);
  expect(stations).not.toEqual([]);
  const others = street.group.children.filter((part) => !street.vehicles.some(({ group }) => group === part));
  for (const station of stations) expect(others.flatMap((other) => intruders(other, station, HALL))).toEqual([]);
});
