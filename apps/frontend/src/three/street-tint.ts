import * as THREE from 'three';

export const tint = (hex: number, strength = 1) =>
  new THREE.Color(hex).multiplyScalar(strength).toArray() as [number, number, number];
