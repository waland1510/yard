// @vitest-environment jsdom
import * as THREE from 'three';
import { installFakeCanvas } from '../test/fake-canvas';
import { hallPrints } from './hall-prints';
import { pierPrints } from './pier-prints';
import { printBook } from './print-book';
import { packed } from './sheet-packing';

beforeEach(() => installFakeCanvas());
afterEach(() => vi.restoreAllMocks());

it('packed_manySizes_overlapNowhereAndStayOnTheSheet', () => {
  const sizes = Array.from({ length: 60 }, (_, i) => [40 + ((i * 37) % 300), 20 + ((i * 53) % 190)] as const);
  const { places, height } = packed(sizes, 1024, 4);
  expect(places.map(({ w, h }) => [w, h])).toEqual(sizes);
  for (const [i, a] of places.entries()) {
    expect(a.x + a.w).toBeLessThanOrEqual(1024);
    expect(a.y + a.h).toBeLessThanOrEqual(height);
    for (const b of places.slice(i + 1))
      expect(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y).toBe(true);
  }
});

const spanOf = ({ attributes }: THREE.BufferGeometry) =>
  new THREE.Box2().setFromPoints(
    Array.from(
      { length: attributes.uv.count },
      (_, i) => new THREE.Vector2(attributes.uv.getX(i), attributes.uv.getY(i))
    )
  );

it('printed_everyPicture_hasAPlaceOfItsOwn', () => {
  const draw = vi.fn();
  const book = printBook('spec-book', {
    wide: { wide: 2, tall: 0.5, scale: 400, draw },
    tall: { wide: 0.4, tall: 1.6, scale: 400, draw },
    small: { wide: 0.1, tall: 0.1, scale: 400, draw },
  });
  const spans = (['wide', 'tall', 'small'] as const).map((name) => spanOf(book.printSheet(name)));
  for (const [i, span] of spans.entries()) {
    expect(new THREE.Box2(new THREE.Vector2(0, 0), new THREE.Vector2(1, 1)).containsBox(span)).toBe(true);
    for (const other of spans.slice(i + 1)) expect(span.intersectsBox(other)).toBe(false);
  }
  expect(draw).not.toHaveBeenCalled();
  expect(book.picture().source.data).toBeInstanceOf(HTMLCanvasElement);
  expect(draw).toHaveBeenCalledTimes(3);
});

it.each([
  ['booking hall', hallPrints],
  ['pier', pierPrints],
])('picture_ofThe_%s_canBePainted', (_, book) => {
  expect(() => book.picture().source.data).not.toThrow();
});
