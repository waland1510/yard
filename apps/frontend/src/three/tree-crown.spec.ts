import * as THREE from 'three';
import { Grove, growHedge } from './foliage';
import { makeRng } from './rng';
import { crownClusters, type Outline, reachAt } from './tree-crown';

const OUTLINE: Outline = { foot: 0.32, wide: 0.4, widest: 0.42, above: 2.2, below: 1.8 };
const plan = (seed: number) => crownClusters(makeRng(seed), OUTLINE, 9, 24, new THREE.Vector3());

it('reachAt_footAndTop_closeTheCrown', () => {
  expect(reachAt(OUTLINE, 0)).toBeCloseTo(0);
  expect(reachAt(OUTLINE, 1)).toBeCloseTo(0);
  expect(reachAt(OUTLINE, OUTLINE.widest)).toBeCloseTo(OUTLINE.wide);
});

it('crownClusters_everyTree_leavesRoomToWalkUnderIt', () => {
  for (let seed = 1; seed < 20; seed++) {
    for (const { middle, size } of plan(seed)) {
      expect(middle.y - size.y).toBeGreaterThanOrEqual(OUTLINE.foot * 9 - 1e-6);
    }
  }
});

it('crownClusters_sameSeed_growsTheSameCrown', () => {
  expect(plan(7)).toEqual(plan(7));
  expect(plan(7)).not.toEqual(plan(8));
});

it('growHedge_leaves_stayCloseToTheClippedShape', () => {
  const { position } = growHedge(makeRng(3), { size: [2, 1, 0.6], colours: [0x557733] }).attributes;
  const reach = new THREE.Box3().setFromBufferAttribute(position as THREE.BufferAttribute);
  const beyond = reach
    .getSize(new THREE.Vector3())
    .sub(new THREE.Vector3(2, 1, 0.6))
    .toArray();
  expect(Math.min(...beyond)).toBeGreaterThan(-0.1);
  expect(Math.max(...beyond)).toBeLessThan(0.7);
});

it('grove_hedgesOfOneSize_shareTheirGeometry', () => {
  const grove = new Grove(makeRng(4), 2);
  for (let i = 0; i < 12; i++) grove.hedge([i * 3, 0, 0], [2, 1, 0.6], 0x557733);
  const group = new THREE.Group();
  grove.addTo(group);
  const planted = group.children.filter((part) => part instanceof THREE.InstancedMesh);
  expect(planted.length).toBeLessThanOrEqual(2);
  expect(planted.reduce((sum, { count }) => sum + count, 0)).toBe(12);
});
