import * as THREE from 'three';
import { atOnce } from './in-turns';
import { type StatuePose, statue, statuesAhead } from './memorial-statues';
import { makeRng } from './rng';
import { StreetKit } from './street-kit';

const HEIGHT = 2;
const POSES = ['bearer', 'shelter', 'herald', 'queen'] as const satisfies readonly StatuePose[];

function posed(pose: StatuePose, near: boolean) {
  const kit = new StreetKit(true, makeRng(1));
  atOnce(statuesAhead([[pose, near]]));
  const { right, left, crown } = statue(kit, 0xffffff, [0, 0, 0], { pose, height: HEIGHT, near });
  const stone = kit.layers.get('solid')?.geometry() ?? new THREE.BufferGeometry();
  stone.computeBoundingBox();
  const box = stone.boundingBox ?? new THREE.Box3();
  return { box, hands: [right, left].map((hand) => new THREE.Vector3(...hand)), crown };
}

describe('statues of a monument', () => {
  it.each(POSES.flatMap((pose) => [true, false].map((near) => ({ pose, near }))))(
    'statue_ofThe_$pose (near: $near)_standsOnItsPlinthAndHoldsItsHandsWithinReach',
    ({ pose, near }) => {
      const { box, hands, crown } = posed(pose, near);

      expect(box.min.y).toBeGreaterThan(-0.05);
      expect(box.min.y).toBeLessThan(0.08);
      expect(box.max.y).toBeGreaterThan(crown);
      for (const hand of hands) expect(box.containsPoint(hand)).toBe(true);
    }
  );
});
