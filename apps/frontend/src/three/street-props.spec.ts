import * as THREE from 'three';
import { growIn } from './foliage-season';
import { makeRng } from './rng';
import { StreetKit } from './street-kit';
import { crown, tree } from './street-props';

it('leafCards_onAPhone_neverTurnTheirEdgeToTheCrossing', () => {
  const kit = new StreetKit(false);
  for (let side = 0; side < 4; side++) {
    kit.at(side, 0, -2 * side, (side * Math.PI) / 2, () => {
      tree(kit, makeRng(side), [0, 0, 1, 1], -5.4, 12.6, 1.8, [0xffffff]);
      crown(kit, makeRng(side), [0, 0, 1, 1], [2, 1, 9], [1.2, 0.5, 0.4], 14, 0.6, [0xffffff]);
    });
  }
  const position = kit.layer('cutout').geometry().attributes.position as THREE.BufferAttribute;
  const corner = (i: number) => new THREE.Vector3().fromBufferAttribute(position, i);
  const eye = new THREE.Vector3(0, 1.7, 0);
  const opened: number[] = [];
  for (let i = 0; i < position.count; i += 4) {
    const { normal } = new THREE.Plane().setFromCoplanarPoints(corner(i), corner(i + 1), corner(i + 2));
    const middle = corner(i).lerp(corner(i + 2), 0.5);
    opened.push(Math.abs(normal.dot(eye.clone().sub(middle).normalize())));
  }
  expect(opened).toHaveLength(4 * (34 + 14));
  expect(Math.min(...opened)).toBeGreaterThan(0.4);
});

it('tree_onAPhoneInWinter_wearsTwigsThatStartAtItsLimbs', () => {
  const kit = new StreetKit(false);
  growIn({ season: 'winter', world: 'classic' }, () => tree(kit, makeRng(3), [0, 0, 1, 1], 0, 0, 1.2, [0xffffff]));
  const { position, uv } = kit.layer('cutout').geometry().attributes;
  const wood = kit.layer('solid').geometry().toNonIndexed().attributes.position;
  const corner = (from: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, i: number) =>
    new THREE.Vector3().fromBufferAttribute(from, i);
  const bark = Array.from(
    { length: wood.count / 3 },
    (_, i) => new THREE.Triangle(corner(wood, i * 3), corner(wood, i * 3 + 1), corner(wood, i * 3 + 2))
  );
  expect(position.count).toBeGreaterThan(4 * 20);
  for (let card = 0; card < position.count; card += 4) {
    const all = [0, 1, 2, 3].map((i) => card + i);
    for (const i of all) expect(uv.getX(i)).toBeGreaterThanOrEqual(0.5);
    const [left, right] = all.filter((i) => uv.getY(i) < 0.5).map((i) => corner(position, i));
    const foot = left.add(right).divideScalar(2);
    const near = Math.min(...bark.map((side) => side.closestPointToPoint(foot, new THREE.Vector3()).distanceTo(foot)));
    expect(near).toBeLessThan(0.1);
  }
});
