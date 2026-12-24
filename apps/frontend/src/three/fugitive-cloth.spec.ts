import * as THREE from 'three';
import { garment, sewn } from './fugitive-cloth';

const JACKET = [
  [0.265, 0.74],
  [0.24, 0.92],
  [0.19, 1.08],
  [0.235, 1.3],
  [0.225, 1.44],
  [0.085, 1.55],
] as const;
const [LOW, HIGH] = [0.76, 1.5];
const HALF = 0.4;

describe('fugitive cloth', () => {
  it.each(['near', 'far'] as const)('sewn_downTheFrontOfAJacketSeenFrom_%s_isNowhereBuriedInIt', (grain) => {
    const jacket = new THREE.Mesh(garment(grain, JACKET));
    const front = [
      [LOW, -HALF, HALF],
      [HIGH, -HALF, HALF],
    ] as const;
    const shirt = new THREE.Mesh(sewn(grain, JACKET, front, { out: 0.007 }));
    const ray = new THREE.Raycaster();
    const buried: string[] = [];
    for (let y = LOW + 0.005; y < HIGH; y += 0.01) {
      for (const angle of [-0.36, -0.2, -0.05, 0.12, 0.28]) {
        const inwards = new THREE.Vector3(-Math.sin(angle), 0, -Math.cos(angle));
        ray.set(inwards.clone().negate().setY(y), inwards);
        const [first] = ray.intersectObjects([jacket, shirt]);
        if (first.object !== shirt) buried.push(`${y.toFixed(3)} at ${angle}`);
      }
    }
    expect(buried).toEqual([]);
  });
});
