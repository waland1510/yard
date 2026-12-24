import * as THREE from 'three';
import { palmTree } from './palm-tree';
import { makeRng } from './rng';
import { StreetKit } from './street-kit';

function palmAt(away: number, fine: boolean) {
  const kit = new StreetKit(fine);
  kit.at(0, 0, -away, 0, () => palmTree(kit, makeRng(7), 0, 0, 6.4));
  const reach = new THREE.Box3();
  let triangles = 0;
  for (const batch of kit.layers.values()) {
    const { index, attributes } = batch.geometry();
    triangles += (index?.count ?? attributes.position.count) / 3;
    reach.union(new THREE.Box3().setFromBufferAttribute(attributes.position as THREE.BufferAttribute));
  }
  return { layers: [...kit.layers.keys()], reach, triangles };
}

it.each([12, 40])('palmTree_onAPhoneAt%iMetres_isTheSameTreeInSolidBlades', (away) => {
  const [fine, plain] = [palmAt(away, true), palmAt(away, false)];
  expect(plain.layers).not.toContain('cutout');
  expect(plain.triangles).toBeLessThan(fine.triangles * 0.4);
  expect(plain.reach.min.distanceTo(fine.reach.min)).toBeLessThan(0.7);
  expect(plain.reach.max.distanceTo(fine.reach.max)).toBeLessThan(0.7);
});
