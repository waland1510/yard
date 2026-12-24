import * as THREE from 'three';
import { GROUND_TILE, type GroundKind, groundMaterial, groundTexture } from './ground-surfaces';
import { patchesOn } from './material-patch';

const KINDS: GroundKind[] = ['asphalt', 'boulevard', 'paving', 'setts', 'terrazzo', 'gravel', 'grass'];

const texels = (texture: THREE.DataTexture) => ({
  data: texture.image.data as Uint8Array,
  size: texture.image.width,
});

function meanStepAfter({ data, size }: { data: Uint8Array; size: number }, at: number, columns: boolean) {
  let sum = 0;
  const next = (at + 1) % size;
  for (let k = 0; k < size; k++) {
    const [a, b] = columns ? [k * size + at, k * size + next] : [at * size + k, next * size + k];
    sum += Math.abs(data[a * 4 + 1] - data[b * 4 + 1]);
  }
  return sum / size;
}

it.each(KINDS)('groundTexture_%s_runsOnAcrossTheEdgeOfItsTile', (kind) => {
  const picture = texels(groundTexture(kind, 'low'));
  for (const columns of [true, false]) {
    const inside = Array.from({ length: picture.size - 1 }, (_, at) => meanStepAfter(picture, at, columns));
    expect(meanStepAfter(picture, picture.size - 1, columns)).toBeLessThanOrEqual(Math.max(...inside) * 1.05);
  }
});

it.each(KINDS)('groundTexture_%s_isPaintedTheSameEveryTime', async (kind) => {
  const first = texels(groundTexture(kind, 'low')).data;
  vi.resetModules();
  const again = await import('./ground-surfaces');
  const second = texels(again.groundTexture(kind, 'low')).data;
  expect(second).not.toBe(first);
  expect(Buffer.compare(first, second)).toBe(0);
});

it('groundMaterial_onHigh_sharesItsMapsAndLetsTheWorldFindThem', () => {
  const [a, b] = [
    groundMaterial('paving', { quality: 'high' }),
    groundMaterial('paving', { quality: 'high', wet: true }),
  ];
  const maps = (material: THREE.Material) => Object.values(material).filter((value) => value instanceof THREE.Texture);
  expect(maps(a)).toHaveLength(3);
  expect(maps(b)).toEqual(maps(a));
  expect(a).not.toBe(b);
  expect(a.customProgramCacheKey()).toBe(b.customProgramCacheKey());
});

it('groundMaterial_onLow_isAPlainMaterialWithASmallerPicture', () => {
  const [low, high] = (['low', 'high'] as const).map((quality) => groundMaterial('asphalt', { quality }));
  expect(patchesOn(low)).toEqual([]);
  expect(patchesOn(high)).toEqual(['surface:ground']);
  expect(low.map).toBe(groundTexture('asphalt', 'low'));
  expect(texels(groundTexture('asphalt', 'low')).size).toBeLessThan(texels(groundTexture('asphalt', 'high')).size);
});

it('groundMaterial_options_reachTheMaterial', () => {
  const dry = groundMaterial('setts', { quality: 'low', tint: 0x336699, vertexColors: true });
  const wet = groundMaterial('setts', { quality: 'low', wet: 0.6 });
  expect(dry.color.getHex()).toBe(0x336699);
  expect(dry.vertexColors).toBe(true);
  expect(wet.roughness).toBeLessThan(dry.roughness);
});

it('groundMaterial_laidOnAnotherTile_stretchesACopyOfTheSharedPicture', () => {
  const [plain, laid, again] = [undefined, 8, 8].map((across) => groundMaterial('setts', { quality: 'high', across }));
  expect(plain.map).toBe(groundTexture('setts', 'high'));
  expect(plain.map?.repeat.x).toBe(1);
  expect(laid.map?.repeat.x).toBeCloseTo(8 / GROUND_TILE.setts);
  expect(laid.map?.source).toBe(plain.map?.source);
  expect(again.map).toBe(laid.map);
});
