import type * as THREE from 'three';
import { type Cut, figureBody } from './figure-bodies';
import { BONES } from './figure-bones';
import { figureHead } from './figure-heads';

const CUTS: readonly Cut[] = ['coat', 'jacket', 'parka', 'dress', 'robe'];
const values = (geometry: THREE.BufferGeometry, name: string) => Array.from(geometry.getAttribute(name).array);
const triangles = (geometry: THREE.BufferGeometry) =>
  (geometry.index?.count ?? geometry.getAttribute('position').count) / 3;

describe.each(CUTS)('figureBody_%s', (cut) => {
  it('figureBody_builtTwice_isTheSame', () => {
    expect(values(figureBody(cut, 'near'), 'position')).toEqual(values(figureBody(cut, 'near'), 'position'));
  });

  it.each(['near', 'far'] as const)('figureBody_%s_isFiniteAndStandsOnTheGround', (grain) => {
    const body = figureBody(cut, grain);
    for (const name of Object.keys(body.attributes)) expect(values(body, name).every(Number.isFinite)).toBe(true);
    body.computeBoundingBox();
    expect(body.boundingBox?.min.y).toBeCloseTo(0, 1);
  });

  it('figureBody_farAway_costsLessThanHalf', () => {
    expect(triangles(figureBody(cut, 'far'))).toBeLessThan(triangles(figureBody(cut, 'near')) / 2);
  });

  it('figureBody_everyVertex_hangsOnRealBonesWithFullWeight', () => {
    const body = figureBody(cut, 'near');
    const [bones, weights] = [body.getAttribute('bones'), body.getAttribute('pulls')];
    for (let i = 0; i < bones.count; i++) {
      let sum = 0;
      for (let k = 0; k < bones.itemSize; k++) {
        const bone = bones.getComponent(i, k);
        expect(bone >= 0 && bone < BONES).toBe(true);
        sum += weights.getComponent(i, k);
      }
      expect(sum).toBeCloseTo(1, 4);
    }
  });
});

it('figureHead_nearAndFar_sitsOnTheNeckAndLosesDetailFarAway', () => {
  const [near, far] = [figureHead('near'), figureHead('far')];
  near.computeBoundingBox();
  expect(near.boundingBox?.max.y).toBeGreaterThan(0.17);
  expect(near.boundingBox?.max.y).toBeLessThan(0.22);
  expect(triangles(far)).toBeLessThan(triangles(near) / 2);
});
