import * as THREE from 'three';
import { CASK_BOARDS, CASK_HOOPS } from './wizard-cask';

function faces({ index, attributes: { position } }: THREE.BufferGeometry) {
  if (!index) throw new Error('No index');
  return Array.from({ length: index.count / 3 }, (_, i) => {
    const [a, b, c] = [0, 1, 2].map((k) => new THREE.Vector3().fromBufferAttribute(position, index.getX(i * 3 + k)));
    const middle = a.clone().add(b).add(c).divideScalar(3);
    const facing = new THREE.Triangle(a, b, c).getNormal(new THREE.Vector3());
    return { middle, facing, outward: facing.x * middle.x + facing.z * middle.z };
  });
}

it('caskHoops_everyBand_looksAwayFromTheStaves', () => {
  const bands = faces(CASK_HOOPS).filter(({ facing }) => Math.abs(facing.y) < 0.7);
  expect(bands.length).toBeGreaterThan(0);
  expect(bands.filter(({ outward }) => outward <= 0)).toEqual([]);
});

it('caskBoards_headAndRim_lookUp', () => {
  const flat = faces(CASK_BOARDS).filter(({ facing, middle }) => Math.abs(facing.y) > 0.7 && middle.y > 0.8);
  expect(flat.length).toBeGreaterThan(0);
  expect(flat.filter(({ facing }) => facing.y < 0)).toEqual([]);
});

it('caskBoards_insideOfTheRim_looksInwards', () => {
  const inner = faces(CASK_BOARDS).filter(
    ({ facing, middle }) => middle.y > 0.86 && middle.y < 0.89 && Math.abs(facing.y) < 0.2
  );
  expect(inner.length).toBeGreaterThan(0);
  expect(inner.filter(({ outward }) => outward >= 0)).toEqual([]);
});
