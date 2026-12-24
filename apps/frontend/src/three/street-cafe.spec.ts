import type * as THREE from 'three';
import { makeRng } from './rng';
import { cafeTable } from './street-cafe';
import { StreetKit } from './street-kit';

const triangles = ({ index, attributes }: THREE.BufferGeometry) => (index?.count ?? attributes.position.count) / 3;

function laid(away: number) {
  const luck = makeRng(8);
  const kit = new StreetKit(true, luck);
  kit.at(0, 0, -away, 0, () => cafeTable(kit, 0, 0, 0xffffff, 0x5a3520));
  const total = [...kit.layers.values()].reduce((sum, batch) => sum + triangles(batch.geometry()), 0);
  return { total, next: luck() };
}

it('cafeTable_furtherOff_isPlainerButLeavesTheStreetsLuckAlone', () => {
  const [near, far, farthest] = [laid(6), laid(24), laid(40)];
  expect(far.total).toBeLessThan(near.total * 0.4);
  expect(farthest.total).toBeLessThan(far.total);
  expect([far.next, farthest.next]).toEqual([near.next, near.next]);
});
