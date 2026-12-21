import * as THREE from 'three';
import { fountainSpray } from './fountain-spray';

export function buildFountain(parent: THREE.Group) {
  const group = new THREE.Group();
  group.position.set(0, 0.08, -19);
  parent.add(group);
  const stone = new THREE.MeshStandardMaterial({ color: 0xe2c598, roughness: 0.74 });
  const bronze = new THREE.MeshStandardMaterial({ color: 0x38615a, metalness: 0.48, roughness: 0.43 });
  const water = new THREE.MeshStandardMaterial({
    color: 0x579eaa,
    roughness: 0.14,
    metalness: 0.24,
    emissive: 0x123b42,
  });
  // Turn the limestone coping, pedestal and bronze bowls around a common axis.
  function turn(material: THREE.Material, profile: [number, number][]) {
    const surface = new THREE.LatheGeometry(
      profile.map(([r, y]) => new THREE.Vector2(r, y)),
      48
    );
    const mesh = new THREE.Mesh(surface, material);
    mesh.castShadow = material !== water;
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  turn(stone, [
    [2.36, 0],
    [2.36, 0.13],
    [2.25, 0.18],
    [2.25, 0.46],
    [2.34, 0.5],
    [2.34, 0.62],
    [2.08, 0.62],
    [2.08, 0.25],
  ]);
  turn(water, [
    [2.1, 0.53],
    [0, 0.53],
  ]);
  turn(bronze, [
    [0.64, 0.46],
    [0.64, 0.78],
    [0.42, 0.91],
    [0.27, 1.29],
    [0.4, 1.52],
    [0.85, 1.67],
    [1.16, 1.92],
    [1.16, 2.03],
    [0, 2.03],
  ]);
  turn(stone, [
    [0.42, 2.03],
    [0.25, 2.16],
    [0.16, 2.52],
    [0.68, 2.8],
    [0.68, 2.91],
    [0, 2.91],
  ]);
  turn(bronze, [
    [0.24, 2.91],
    [0.11, 3.13],
    [0, 3.13],
  ]);

  return fountainSpray(group, [
    { count: 16, start: 1.13, end: 1.94, y: 2.03, landing: 0.54, lift: 0.23 },
    { count: 10, start: 0.62, end: 1.05, y: 2.91, landing: 2.04, lift: 0.14 },
    { count: 12, start: 0.04, end: 0.52, y: 3.12, landing: 2.94, lift: 0.65 },
  ]);
}
