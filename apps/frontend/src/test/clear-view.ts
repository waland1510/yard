import * as THREE from 'three';
import { CloseUp } from '../three/close-up';
import { patchesOn } from '../three/material-patch';
import { createRoomFooting } from '../three/room-footing';
import { createStroll } from '../three/stroll';
import type { Room } from '../three/vehicle-kit';

const CELL = 0.12;
const FRAME = 1 / 60;
const PATIENCE = 90;

interface Piece {
  face: THREE.Triangle;
  name: string;
}
type Cells = Map<string, Piece[]>;

const cellOf = (metres: number) => Math.floor(metres / CELL);
const isShown = (thing: THREE.Object3D | null): boolean => !thing || (thing.visible && isShown(thing.parent));

function isSolid({ name, material, parent }: THREE.Mesh): boolean {
  const [paint] = [material].flat();
  if (!paint.visible || !paint.colorWrite) return false;
  if (paint instanceof THREE.ShaderMaterial && paint.transparent) return false;
  if (patchesOn(paint).some((key) => key.startsWith('dissolve'))) return false;
  return ![name, parent?.name ?? ''].some((each) => /shadow|glow|mist|outline|rider/.test(each));
}

function piecesIn(owner: THREE.Object3D, { bounds }: Room): Cells {
  owner.updateMatrixWorld(true);
  const reach = bounds.clone().expandByScalar(0.2);
  const inward = owner.matrixWorld.clone().invert();
  const [own, place, plane] = [new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Plane()];
  const [around, middle] = [new THREE.Box3(), new THREE.Vector3()];
  const cells: Cells = new Map();

  function add(corners: [THREE.Vector3, THREE.Vector3, THREE.Vector3], name: string) {
    around.setFromPoints(corners);
    if (!around.intersectsBox(reach)) return;
    const face = new THREE.Triangle(...corners);
    face.getPlane(plane);
    const { min, max } = around.intersect(reach);
    for (let x = cellOf(min.x); x <= cellOf(max.x); x++)
      for (let y = cellOf(min.y); y <= cellOf(max.y); y++)
        for (let z = cellOf(min.z); z <= cellOf(max.z); z++) {
          middle.set(x + 0.5, y + 0.5, z + 0.5).multiplyScalar(CELL);
          if (Math.abs(plane.distanceToPoint(middle)) > CELL) continue;
          const key = `${x} ${y} ${z}`;
          const there = cells.get(key);
          if (there) there.push({ face, name });
          else cells.set(key, [{ face, name }]);
        }
  }

  owner.traverse((thing) => {
    if (!(thing instanceof THREE.Mesh) || !isSolid(thing) || !isShown(thing)) return;
    const geometry: THREE.BufferGeometry = thing.geometry;
    const { index } = geometry;
    const spots = geometry.getAttribute('position');
    for (let copy = 0; copy < (thing instanceof THREE.InstancedMesh ? thing.count : 1); copy++) {
      place.multiplyMatrices(inward, thing.matrixWorld);
      if (thing instanceof THREE.InstancedMesh) {
        thing.getMatrixAt(copy, own);
        place.multiply(own);
      }
      const corner = (i: number) =>
        new THREE.Vector3().fromBufferAttribute(spots, index ? index.getX(i) : i).applyMatrix4(place);
      for (let i = 0; i < (index?.count ?? spots.count); i += 3)
        add([corner(i), corner(i + 1), corner(i + 2)], thing.name || thing.parent?.name || 'something');
    }
  });
  return cells;
}

interface Step {
  x: number;
  z: number;
  feet: number;
  before: Step | null;
}

const GRID = 0.05;
const WAYS = [-1, 0, 1].flatMap((dx) => [-1, 0, 1].map((dz) => [dx * GRID, dz * GRID] as const));

export interface Outlook {
  troubles: string[];
  floors: [number, number];
}

export function lookAround(
  owner: THREE.Object3D,
  room: Room,
  start: THREE.Vector3,
  { trips, near, shut }: { trips: number; near: number; shut: boolean }
): Outlook {
  room.doors?.(shut ? 0 : 1);
  const camera = new THREE.PerspectiveCamera();
  owner.updateMatrixWorld(true);
  camera.position.copy(owner.localToWorld(start.clone()));
  camera.updateMatrixWorld(true);
  owner.traverse((thing) => {
    if (!(thing instanceof CloseUp)) return;
    thing.ready();
    thing.update(camera);
  });
  const cells = piecesIn(owner, room);
  const solids = [...room.solids, ...((shut ? room.gates : room.apron) ?? [])];
  const footing = createRoomFooting(solids, room.seats);

  function around(from: Step, isThere?: (step: Step) => boolean): { steps: Step[]; end: Step | null } {
    const steps = [from];
    const been = new Set<string>();
    for (const step of steps) {
      if (isThere?.(step)) return { steps, end: step };
      for (const [dx, dz] of WAYS) {
        const [x, z] = [step.x + dx, step.z + dz];
        if (x < room.bounds.min.x || x > room.bounds.max.x || z < room.bounds.min.z || z > room.bounds.max.z) continue;
        const feet = footing.floorAt(x, z, step.feet);
        if (feet === null || footing.crowding(x, z, feet) > 0) continue;
        const key = [x, z, feet * 0.4].map((at) => Math.round(at / GRID)).join(' ');
        if (been.has(key)) continue;
        been.add(key);
        steps.push({ x, z, feet, before: step });
      }
    }
    return { steps, end: null };
  }
  function standing({ x, y, z }: THREE.Vector3): Step | null {
    const spots = [0, 1, 2, 4].flatMap((far) => WAYS.map(([dx, dz]) => [x + dx * far, z + dz * far] as const));
    for (const height of [1.7, 1.2])
      for (const [px, pz] of spots) {
        const feet = footing.floorAt(px, pz, y - height, 1);
        if (feet !== null && footing.crowding(px, pz, feet) === 0) return { x: px, z: pz, feet, before: null };
      }
    return null;
  }

  const first = standing(start);
  if (!first) throw new Error(`Nobody can stand at the start in ${owner.name}`);
  const { steps: everywhere } = around(first);
  const tall = Math.min(1.7, footing.headroom(first.x, first.z, first.feet, true) - 0.12);
  const eye = new THREE.Vector3(first.x, first.feet + tall, first.z);
  const stroll = createStroll({
    eye,
    getFooting: () => footing,
    getState: () => 'aboard',
    turnBy: () => undefined,
    isSteady: () => true,
  });
  const [head, last, on, way] = [eye.clone(), eye.clone(), new THREE.Vector3(), new THREE.Ray()];
  const seen = new Set<string>();
  function look() {
    const far = last.distanceTo(head);
    if (far > 1e-5) way.set(last, on.subVectors(head, last).normalize().clone());
    const [x, y, z] = head.toArray().map(cellOf);
    for (let i = 0; i < 27; i++) {
      const key = `${x + (i % 3) - 1} ${y + (Math.floor(i / 3) % 3) - 1} ${z + Math.floor(i / 9) - 1}`;
      for (const { face, name } of cells.get(key) ?? []) {
        const { a, b, c } = face;
        const isThrough = far > 1e-5 && way.intersectTriangle(a, b, c, false, on) && on.distanceTo(last) <= far;
        if (!isThrough && face.closestPointToPoint(head, on).distanceTo(head) >= near) continue;
        const spot = on.toArray().map((at) => at.toFixed(1));
        seen.add(`${isThrough ? 'through' : 'too near to'} ${name} at ${spot.join(' ')}`);
      }
    }
  }

  let seed = 7;
  const chance = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let trip = 0; trip < trips; trip++) {
    const goal = everywhere[Math.floor(chance() * everywhere.length)];
    const here = standing(eye);
    if (!here) break;
    const { end } = around(here, ({ x, z, feet }) => Math.hypot(x - goal.x, z - goal.z, feet - goal.feet) < GRID);
    const path: Step[] = [];
    for (let step = end; step; step = step.before) path.unshift(step);
    for (let i = 0, idle = 0; i < path.length && idle < PATIENCE; idle++) {
      while (i < path.length && Math.hypot(path[i].x - eye.x, path[i].z - eye.z) < 0.22) {
        i++;
        idle = 0;
      }
      const to = path[Math.min(i, path.length - 1)];
      stroll.steer(trip % 2 ? 1 : 0.9, 0);
      stroll.tick(FRAME, Math.atan2(eye.x - to.x, eye.z - to.z));
      last.copy(head);
      head.copy(eye).add(stroll.sway.lean);
      look();
    }
  }
  stroll.detach();
  const floors = everywhere.map(({ feet }) => feet);
  return { troubles: [...seen], floors: [Math.min(...floors), Math.max(...floors)] };
}
