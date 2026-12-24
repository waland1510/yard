import * as THREE from 'three';
import { figureBody } from './figure-bodies';
import { DYES } from './figure-bones';

it.each([
  ['tails', 1.02],
  ['jacket', 1.15],
  ['waistcoat', 1.16],
  ['coat', 1.19],
] as const)('figureBody_%s_farAway_keepsTheCoatBehindTheShirt', (cut, foot) => {
  const body = figureBody(cut, 'far');
  const figure = new THREE.Mesh(body, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  const seen = new Set<number>();
  for (let y = foot; y < 1.45; y += 0.01) {
    const ray = new THREE.Raycaster(new THREE.Vector3(0, y, 2), new THREE.Vector3(0, 0, -1));
    seen.add(body.attributes.dye.getX(ray.intersectObject(figure)[0]?.face?.a ?? -1));
  }
  expect([...seen]).toEqual([DYES.shirt]);
});
