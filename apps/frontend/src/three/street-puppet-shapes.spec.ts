import * as THREE from 'three';
import { type Cut, figureBody } from './figure-bodies';
import { SHAPES } from './street-puppet-shapes';

const FORWARD = new THREE.Vector3(0, 0, -1);

function reach(geometry: THREE.BufferGeometry, from: THREE.Vector3) {
  geometry.computeBoundingSphere();
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  return new THREE.Raycaster(from, FORWARD).intersectObject(mesh)[0]?.distance ?? Number.POSITIVE_INFINITY;
}

it.each<Cut>(['coat', 'jacket', 'parka'])('rucksack_overA%s_noClothComesThroughItsStraps', (cut) => {
  const [body, rucksack] = [figureBody(cut, 'near'), SHAPES.rucksack('near')];
  for (let x = 0.094; x < 0.131; x += 0.006)
    for (let y = 1.15; y < 1.4; y += 0.03) {
      const from = new THREE.Vector3(x, y, 1);
      expect(reach(rucksack, from)).toBeLessThan(reach(body, from));
    }
});
