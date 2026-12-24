import * as THREE from 'three';

export type Profile = readonly (readonly [radius: number, y: number])[];

export const lathed = (profile: Profile, sides: number) =>
  new THREE.LatheGeometry(
    profile.map(([radius, y]) => new THREE.Vector2(radius, y)),
    sides
  );
