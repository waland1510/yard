import * as THREE from 'three';
import { boughsOf, facetedBoughs, stringOfLights } from './somerset-fir';

it.each([
  ['Big', { height: 12.7, radius: 4.2 }, 3.64],
  ['Small', { height: 4.6, radius: 1.3 }, 1.69],
] as const)('stringOfLights_upA%sTree_restsOnItsBoughs', (_, size, room) => {
  const boughs = boughsOf({ x: 0, z: 0, seed: 2414, ...size }, room);
  const { position } = facetedBoughs(boughs, () => 0.5).attributes;
  const needles = Array.from({ length: position.count }, (_, i) =>
    new THREE.Vector3().fromBufferAttribute(position, i)
  );
  const gaps = stringOfLights(boughs, 0.3).map((bulb) => Math.min(...needles.map((at) => at.distanceTo(bulb))));
  expect(gaps.length).toBeGreaterThan(size.height * 5);
  expect(Math.max(...gaps)).toBeLessThan(0.4);
});
