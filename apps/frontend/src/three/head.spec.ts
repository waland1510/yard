import * as THREE from 'three';
import type { Footing } from './footing';
import { Head } from './head';
import { createRoomFooting } from './room-footing';
import { block } from './vehicle-kit';

const FRAME = 1 / 60;
const PACE = 3;
const FLOOR = block(-3, -1, -3, 3, 0, 3);

function carried(footing: Footing, from: THREE.Vector3, to: THREE.Vector3, head = new Head()) {
  const eye = new THREE.Vector3();
  const frames = Math.ceil(from.distanceTo(to) / (PACE * FRAME));
  return Array.from({ length: frames + 1 }, (_, i) => {
    head.follow(eye.lerpVectors(from, to, i / frames), footing, FRAME);
    return { at: eye.clone().add(head.lean), lean: head.lean.clone() };
  });
}

describe('Head', () => {
  it.each([
    ['aPoleBesideTheWay', block(0.02, 0, -0.02, 0.06, 2.4, 0.02)],
    ['aPoleAlmostInTheWay', block(0.005, 0, -0.02, 0.045, 2.4, 0.02)],
    ['anEdgeRightOverTheEyes', block(-1, 1.71, -0.05, 1, 2, 0.05)],
  ])('follow_past_%s_keepsClearAndStraightensAgain', (_, thing) => {
    const way = carried(createRoomFooting([FLOOR, thing]), new THREE.Vector3(0, 1.7, 1), new THREE.Vector3(0, 1.7, -1));
    for (const { at } of way) expect(thing.distanceToPoint(at)).toBeGreaterThan(0.1);
    expect(Math.max(...way.map(({ lean }) => lean.length()))).toBeGreaterThan(0.03);
    expect(way.at(-1)?.lean.length()).toBeLessThan(0.01);
    for (const [i, { at }] of way.slice(1).entries()) expect(at.distanceTo(way[i].at)).toBeLessThan(0.2);
  });

  it('follow_withNothingNear_doesNotLean', () => {
    const wall = block(1, 0, -3, 1.2, 2.4, 3);
    const way = carried(
      createRoomFooting([FLOOR, wall]),
      new THREE.Vector3(0, 1.7, 1),
      new THREE.Vector3(0.8, 1.7, -1)
    );
    for (const { lean } of way) expect(lean.length()).toBeLessThan(1e-9);
  });

  it('follow_eyesThatGoThroughAWall_isNotLeftBehind', () => {
    const wall = block(-3, 0, -0.1, 3, 2.4, 0.1);
    const way = carried(createRoomFooting([FLOOR, wall]), new THREE.Vector3(0, 1.7, 1), new THREE.Vector3(0, 1.7, -1));
    for (const { lean } of way) expect(lean.length()).toBeLessThan(0.7);
    expect(way.at(-1)?.lean.length()).toBeLessThan(0.01);
  });

  it('follow_eyesPutSomewhereElse_isThereAtOnce', () => {
    const head = new Head();
    const footing = createRoomFooting([FLOOR, block(-1, 1.65, -0.05, 1, 2, 0.05)]);
    carried(footing, new THREE.Vector3(0, 1.6, 1), new THREE.Vector3(0, 1.6, 0), head);
    expect(head.lean.length()).toBeGreaterThan(0.03);
    head.follow(new THREE.Vector3(2, 1.7, 2), footing, FRAME);
    expect(head.lean.length()).toBe(0);
    carried(footing, new THREE.Vector3(0, 1.6, 1), new THREE.Vector3(0, 1.6, 0), head);
    head.forget();
    expect(head.lean.length()).toBe(0);
  });

  it('follow_whereNothingSaysWhatIsSolid_neverLeans', () => {
    const street: Footing = {
      ready: true,
      survey: () => undefined,
      floorAt: () => 0,
      crowding: () => 0,
      headroom: () => 50,
    };
    const way = carried(street, new THREE.Vector3(0, 1.7, 1), new THREE.Vector3(0, 1.7, -1));
    for (const { lean } of way) expect(lean.length()).toBe(0);
  });
});
