import * as THREE from 'three';
import type { LampMark } from '../lamp-light';
import { markRestless } from '../mesh-flags';
import { isAlive } from '../repaint';
import { type Layer, StreetKit } from '../street-kit';

type Gone = (x: number, y: number, z: number, part: string) => boolean;

/** Cuts pieces out of a set's big batches, judging each triangle by its middle, in the set's own frame. */
export function clearOut(london: THREE.Group, gone: Gone) {
  const middle = new THREE.Vector3();
  for (const mesh of london.children) {
    if (!(mesh instanceof THREE.Mesh) || isAlive(mesh)) continue;
    const { geometry }: { geometry: THREE.BufferGeometry } = mesh;
    const { index, attributes } = geometry;
    if (!index || geometry.groups.length > 0) continue;
    mesh.updateMatrix();
    const kept: number[] = [];
    for (let i = 0; i < index.count; i += 3) {
      const corners = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
      middle.set(0, 0, 0);
      for (const corner of corners) {
        middle.x += attributes.position.getX(corner) / 3;
        middle.y += attributes.position.getY(corner) / 3;
        middle.z += attributes.position.getZ(corner) / 3;
      }
      middle.applyMatrix4(mesh.matrix);
      if (!gone(middle.x, middle.y, middle.z, mesh.name)) kept.push(...corners);
    }
    if (kept.length < index.count) geometry.setIndex(kept);
  }
}

/** Sends home the performers whose stage is `stage`: their figures come right after it, up to their shadows. */
export function sendHome(london: THREE.Group, stage: (part: THREE.Object3D) => boolean) {
  const from = london.children.findIndex(stage);
  if (from < 0) return;
  const to = london.children.findIndex((part, i) => i > from && part.name === 'life-shade');
  for (const part of london.children.slice(from, to + 1)) part.removeFromParent();
}

export function relight(london: THREE.Group, colour: (mark: LampMark) => number) {
  const marks: LampMark[] = london.userData.lamps ?? [];
  for (const mark of marks) mark.colour = colour(mark);
}

/** Whatever layer a prop asks for, it lands in one mesh, so that any of them can be made to move. */
class OnePiece extends StreetKit {
  override layer(_: Layer) {
    return super.layer('solid');
  }
}

function inOnePiece(draw: (kit: StreetKit) => void) {
  const kit = new OnePiece();
  draw(kit);
  return kit.layer('solid').geometry();
}

const FINISH = {
  matt: () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, side: THREE.DoubleSide }),
  gloss: () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.1 }),
  glow: () => new THREE.MeshBasicMaterial({ vertexColors: true }),
} as const;

export type Finish = keyof typeof FINISH;

function finished(finish: Finish) {
  const material = FINISH[finish]();
  material.userData.surface = 'none';
  return material;
}

/** A piece that moves by itself, in one drawing call. */
export function puppet(parent: THREE.Object3D, name: string, draw: (kit: StreetKit) => void, finish: Finish = 'matt') {
  const mesh = new THREE.Mesh(inOnePiece(draw), finished(finish));
  mesh.name = name;
  mesh.castShadow = finish !== 'glow';
  markRestless(mesh);
  parent.add(mesh);
  return mesh;
}

/** Many of the same thing in one drawing call, each posed every frame. */
export function flock(
  parent: THREE.Object3D,
  name: string,
  count: number,
  draw: (kit: StreetKit) => void,
  finish: Finish = 'matt'
) {
  const mesh = new THREE.InstancedMesh(inOnePiece(draw), finished(finish), count);
  mesh.name = name;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  parent.add(mesh);
  const each = new THREE.Object3D();
  return {
    mesh,
    pose: (place: (each: THREE.Object3D, index: number) => void) => {
      for (let i = 0; i < count; i++) {
        each.position.set(0, 0, 0);
        each.rotation.set(0, 0, 0);
        each.scale.setScalar(1);
        place(each, i);
        each.updateMatrix();
        mesh.setMatrixAt(i, each.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
