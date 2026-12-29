import * as THREE from 'three';
import { WindowKeeper } from '../window-keeper';

const spot = new THREE.Vector3();
const place = new THREE.Matrix4();
const GONE = new THREE.Matrix4().makeScale(0, 0, 0);

const meshesOf = (set: THREE.Group) => {
  const found: { mesh: THREE.Mesh; toSet: THREE.Matrix4 }[] = [];
  set.updateMatrixWorld(true);
  const home = set.matrixWorld.clone().invert();
  set.traverse((mesh) => {
    if (mesh instanceof THREE.Mesh) found.push({ mesh, toSet: home.clone().multiply(mesh.matrixWorld) });
  });
  return found;
};

const isMoving = (mesh: THREE.InstancedMesh) => mesh.instanceMatrix.usage !== THREE.StaticDrawUsage;

/** Without it there would be real rooms in the air when one comes near. */
function emptyRooms(set: THREE.Group, box: THREE.Box3) {
  const home = set.matrixWorld.clone().invert();
  set.traverse((part) => {
    if (part instanceof WindowKeeper)
      part.forget((sill) => box.containsPoint(sill.applyMatrix4(part.matrixWorld).applyMatrix4(home)));
  });
}

/** Shapes can be shared with later visits, so a changed one is always a copy. */
function copyOf(geometry: THREE.BufferGeometry) {
  const copy = new THREE.BufferGeometry();
  for (const [name, attribute] of Object.entries(geometry.attributes)) copy.setAttribute(name, attribute);
  copy.setIndex(geometry.index);
  for (const { start, count, materialIndex } of geometry.groups) copy.addGroup(start, count, materialIndex);
  return copy;
}

/** Takes away whatever of London's set lies wholly inside the box. */
export function cutAway(set: THREE.Group, box: THREE.Box3) {
  for (const { mesh, toSet } of meshesOf(set)) {
    if (mesh instanceof THREE.InstancedMesh) {
      if (isMoving(mesh)) continue;
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, place);
        if (box.containsPoint(spot.setFromMatrixPosition(place).applyMatrix4(toSet))) mesh.setMatrixAt(i, GONE);
      }
      continue;
    }
    const { index } = mesh.geometry;
    const position = mesh.geometry.getAttribute('position');
    if (!index) continue;
    const inside = Array.from({ length: position.count }, (_, i) =>
      box.containsPoint(spot.fromBufferAttribute(position, i).applyMatrix4(toSet))
    );
    if (!inside.includes(true)) continue;
    const left: number[] = [];
    for (let i = 0; i < index.count; i += 3) {
      const corners = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
      if (!corners.every((corner) => inside[corner])) left.push(...corners);
    }
    mesh.geometry = copyOf(mesh.geometry).setIndex(left);
  }
  emptyRooms(set, box);
}

export interface Bend {
  /** Only what stands inside is bent. */
  within: THREE.Box3;
  /** Moves a point of the set. */
  move: (point: THREE.Vector3) => THREE.Vector3;
}

const STEP = 0.4;
const [middle, tip] = [new THREE.Vector3(), new THREE.Vector3()];
const AXES = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)];

/** How a small thing standing at the point is turned and moved. */
export function slopeAt(point: THREE.Vector3, move: Bend['move']) {
  middle.copy(point);
  const moved = move(point.clone());
  const [x, y, z] = AXES.map((axis) => {
    const ahead = move(tip.copy(middle).addScaledVector(axis, STEP)).clone();
    const behind = move(tip.copy(middle).addScaledVector(axis, -STEP));
    return ahead.sub(behind).divideScalar(STEP * 2);
  });
  return new THREE.Matrix4()
    .makeBasis(x, y, z)
    .setPosition(moved)
    .multiply(new THREE.Matrix4().makeTranslation(-middle.x, -middle.y, -middle.z));
}

export function bent(set: THREE.Group, { within, move }: Bend) {
  for (const { mesh, toSet } of meshesOf(set)) {
    const back = toSet.clone().invert();
    if (mesh instanceof THREE.InstancedMesh) {
      if (isMoving(mesh)) continue;
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, place);
        place.premultiply(toSet);
        spot.setFromMatrixPosition(place);
        if (!within.containsPoint(spot)) continue;
        mesh.setMatrixAt(i, place.premultiply(slopeAt(spot, move)).premultiply(back));
      }
      continue;
    }
    const position = mesh.geometry.getAttribute('position');
    const fresh = new Float32Array(position.count * 3);
    let touched = false;
    for (let i = 0; i < position.count; i++) {
      spot.fromBufferAttribute(position, i).applyMatrix4(toSet);
      if (within.containsPoint(spot)) {
        move(spot);
        touched = true;
      }
      spot.applyMatrix4(back).toArray(fresh, i * 3);
    }
    if (touched) mesh.geometry = copyOf(mesh.geometry).setAttribute('position', new THREE.BufferAttribute(fresh, 3));
  }
  emptyRooms(set, within);
}
