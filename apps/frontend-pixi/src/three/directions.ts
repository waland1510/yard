import * as THREE from 'three';

export type Direction = 'north' | 'south' | 'east' | 'west';

export const DIRECTION_FORWARD: Record<Direction, THREE.Vector3> = {
  north: new THREE.Vector3(0, 0, -1),
  south: new THREE.Vector3(0, 0, 1),
  east: new THREE.Vector3(1, 0, 0),
  west: new THREE.Vector3(-1, 0, 0),
};
