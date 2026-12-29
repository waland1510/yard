import * as THREE from 'three';
import { neighbour } from './neighbour';
import { type StillLook, seated, stillFigure } from './still-figure';

const RIDER: StillLook = {
  skin: 0xb98363,
  hair: 0x2a211c,
  hairstyle: 'bob',
  cut: 'coat',
  coat: 0x7a3b3f,
  legs: 0x2a2a33,
  shoes: 0x1c1512,
  shirt: 0xe6dfd0,
};
const POSE = seated(0.45);

const triangles = (parts: readonly THREE.BufferGeometry[]) =>
  parts.reduce((sum, part) => sum + (part.index?.count ?? part.attributes.position.count) / 3, 0);

const whole = (grain: 'near' | 'far') => {
  const { body, head } = stillFigure(RIDER, POSE, grain);
  return triangles([body, ...head]);
};

it('neighbour_farAway_isTheCoarseFigure', () => {
  expect(triangles(neighbour(RIDER, POSE, 'far'))).toBe(whole('far'));
});

it('neighbour_closeBy_hasAFineFaceForLessThanAWholeFineFigure', () => {
  const plain = triangles(neighbour(RIDER, POSE, 'near'));
  expect(plain).toBeGreaterThan(whole('far') * 1.4);
  expect(plain).toBeLessThan(whole('near') * 0.75);
  expect(triangles(neighbour(RIDER, POSE, 'near', 'fine'))).toBeGreaterThan(plain);
});

it('neighbour_underAWig_keepsTheWholeSkullTheWigMayLeaveOpen', () => {
  const wig = () => {
    const box = new THREE.BoxGeometry(0.1, 0.1, 0.1);
    return box.setAttribute('color', box.attributes.normal.clone());
  };
  const fine = stillFigure({ ...RIDER, wig }, POSE, 'near').head[0];
  const [, , skull] = neighbour({ ...RIDER, wig }, POSE, 'near');
  expect(triangles([skull])).toBe(triangles([fine]));
});

it('neighbour_dressedWhole_keepsEveryFineFaceOfItsClothes', () => {
  const [body] = neighbour(RIDER, POSE, 'near', 'whole');
  expect(triangles([body])).toBe(triangles([stillFigure(RIDER, POSE, 'near').body]));
});

it('neighbour_closeBy_isNotCutOpenAtTheFace', () => {
  const [, , skull] = neighbour(RIDER, POSE, 'near');
  skull.computeBoundingBox();
  const [, fine] = [null, stillFigure(RIDER, POSE, 'near').head[0]];
  fine.computeBoundingBox();
  expect(skull.boundingBox?.min.y).toBeCloseTo(fine.boundingBox?.min.y ?? 0, 3);
  expect(skull.boundingBox?.max.z).toBeCloseTo(fine.boundingBox?.max.z ?? 0, 3);
});
