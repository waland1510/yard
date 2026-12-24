import { cloudPixels, rooflinePixels } from './sky-textures';

function meanSteps(pixels: Uint8Array, size: number, stride: number) {
  let inside = 0;
  let across = 0;
  for (let y = 0; y < size; y++) {
    const at = (x: number) => pixels[(y * size + x) * stride];
    across += Math.abs(at(0) - at(size - 1));
    inside += Math.abs(at(100) - at(99));
  }
  return { inside: inside / size, across: across / size };
}

it('cloudPixels_madeTwice_areTheSame', () => {
  expect(cloudPixels()).toEqual(cloudPixels());
});

it('cloudPixels_acrossTheEdge_tileWithoutASeam', () => {
  const { inside, across } = meanSteps(cloudPixels(), 256, 2);
  expect(across).toBeLessThan(inside * 2);
});

it('cloudPixels_overOneTile_useTheWholeRange', () => {
  const heaps = cloudPixels().filter((_, i) => i % 2 === 0);
  expect(Math.min(...heaps)).toBeLessThan(8);
  expect(Math.max(...heaps)).toBeGreaterThan(247);
});

it('rooflinePixels_madeTwice_areTheSameUnbrokenTown', () => {
  const roofs = rooflinePixels();
  expect(roofs).toEqual(rooflinePixels());
  expect(Math.min(...roofs)).toBeGreaterThan(0);
  expect(new Set(roofs).size).toBeGreaterThan(40);
});
