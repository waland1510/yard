import * as THREE from 'three';

/** Must match DRUM and CONE in front-shapes.ts, or one edge pokes out past the other. */
const SIDES = 12;

export const LID = new THREE.CircleGeometry(1, SIDES);

export const HALF_LID = {
  over: new THREE.CircleGeometry(1, SIDES, Math.PI, Math.PI),
  under: new THREE.CircleGeometry(1, SIDES, 0, Math.PI),
};
