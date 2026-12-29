import * as THREE from 'three';
import { createFooting, solidBlocks } from '../three/footing';
import { createRoomFooting, withRooms } from '../three/room-footing';
import type { VehicleHandle } from '../three/vehicle-kit';
import { type Places, type Stop, walkOver } from './walk-through';

const REACH = 26;

export function visit(
  vehicle: VehicleHandle,
  start: THREE.Vector3,
  places: Places,
  { shut = false, beside = [] }: { shut?: boolean; beside?: readonly THREE.Mesh[] } = {}
): Stop[] {
  const { group, entrance, room } = vehicle;
  if (!entrance?.solids) throw new Error(`${group.name} cannot be walked into`);
  group.position.set(-2.4, 0, -11);
  group.rotation.y = Math.PI;
  group.updateMatrixWorld(true);
  const scene = new THREE.Scene();
  scene.add(group, new THREE.Mesh(new THREE.PlaneGeometry(2 * REACH, 2 * REACH).rotateX(-Math.PI / 2)));
  for (const mesh of beside) {
    const there = mesh.clone();
    there.applyMatrix4(group.matrixWorld);
    scene.add(there);
  }
  scene.updateMatrixWorld(true);
  const rooms = (room ? [room] : []).map(({ bounds, solids, apron = [], gates = [], seats }) => ({
    owner: group,
    bounds,
    footing: createRoomFooting([...solids, ...(shut ? gates : apron)], seats),
  }));
  const footing = withRooms(createFooting(scene, solidBlocks(group, entrance.solids), REACH, [group]), rooms);
  footing.survey(Number.POSITIVE_INFINITY);

  const world = places.map(([x, z]) => {
    const at = group.localToWorld(new THREE.Vector3(x, 0, z));
    return [at.x, at.z] as const;
  });
  return walkOver(footing, group.localToWorld(start.clone()), world).map(({ eye, off }) => ({
    eye: group.worldToLocal(eye),
    off,
  }));
}
