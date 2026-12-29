// @vitest-environment jsdom
import * as THREE from 'three';
import { awning, awningBelow, nameFoot } from './awnings';
import { StreetKit } from './street-kit';

const STRIPES = [0x7a1f2b, 0xefe6d4] as const;

function extent(build: (kit: StreetKit) => void) {
  const kit = new StreetKit(true);
  build(kit);
  const reach = new THREE.Box3();
  for (const batch of kit.layers.values())
    reach.union(new THREE.Box3().setFromBufferAttribute(batch.geometry().attributes.position as THREE.BufferAttribute));
  return reach;
}

it.each([3.2, 3.6, 4])('awningBelow_shopOf%sMetres_leavesItsNameFreeAndClearsAHat', (height) => {
  const { max, min } = extent((kit) => awningBelow(kit, STRIPES, nameFoot(height), 5));
  expect(max.y).toBeLessThanOrEqual(nameFoot(height) + 0.001);
  expect(min.y).toBeGreaterThan(1.8);
  expect(max.z).toBeGreaterThan(1.1);
});

it('awning_atItsOwnHeight_risesToTheWallBehindIt', () => {
  const { max } = extent((kit) => awning(kit, STRIPES, 0, 2.4, 4));
  expect(max.y).toBeGreaterThan(3.1);
});
