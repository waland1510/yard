import * as THREE from 'three';
import { growIn } from './foliage-season';
import { gelatoCart } from './gelato-cart';
import { torchFoot } from './panem-torch-foot';
import { makeRng } from './rng';
import { type Layer, StreetKit } from './street-kit';
import { phoneBox, pillarBox } from './street-props';
import { pump } from './wizard-pump';

const PIECES: Record<string, { draw: (kit: StreetKit) => void; tall: readonly [number, number] }> = {
  phoneBox: { draw: (kit) => phoneBox(kit, 0, 0, 1.4), tall: [2.4, 2.7] },
  pillarBox: { draw: (kit) => pillarBox(kit, 0, 0), tall: [1.4, 1.7] },
  gelatoCart: { draw: (kit) => gelatoCart(kit, [0, 0, 1, 1]), tall: [2.1, 2.9] },
  pump: { draw: pump, tall: [1.6, 2] },
  torchFoot: { draw: torchFoot, tall: [0.42, 0.9] },
};

function placed(draw: (kit: StreetKit) => void, fine = true, seed = 7) {
  const kit = new StreetKit(fine, makeRng(seed), true);
  kit.at(5.6, 0, 27, 0, () => draw(kit));
  const near = kit.stalls.flatMap(({ build }) => [...build()]);
  return { kit, far: [...kit.layers], near };
}

type Drawn = ReturnType<typeof placed>['far'];

function reach(parts: Drawn): THREE.Box3 {
  const box = new THREE.Box3();
  for (const [, batch] of parts) {
    if (batch.empty) continue;
    const geometry = batch.geometry();
    geometry.computeBoundingBox();
    if (geometry.boundingBox) box.union(geometry.boundingBox);
  }
  return box;
}

const triangles = (parts: Drawn) => parts.reduce((sum, [, { size }]) => sum + size / 3, 0);
const layers = (parts: Drawn): Layer[] => parts.filter(([, { empty }]) => !empty).map(([layer]) => layer);

describe.each(Object.entries(PIECES))('%s', (_, { draw, tall }) => {
  it('piece_farAndNear_standsOnThePavementAtTheSameHeight', () => {
    const { far, near } = placed(draw);
    for (const parts of [far, near]) {
      const { min, max } = reach(parts);
      expect(Math.abs(min.y)).toBeLessThan(0.05);
      expect(max.y).toBeGreaterThan(tall[0]);
      expect(max.y).toBeLessThan(tall[1]);
    }
  });

  it('piece_fromAfar_isASketchThatIsBuiltInFullOnlyNearby', () => {
    const { kit, far, near } = placed(draw);
    expect(kit.stalls.length).toBeGreaterThan(0);
    expect(triangles(far)).toBeLessThan(3500);
    expect(triangles(near)).toBeGreaterThan(triangles(far));
  });

  it('piece_builtTwice_isTheSame', () => {
    const places = () => placed(draw).near.map(([, batch]) => Array.from(batch.geometry().attributes.position.array));
    const [once, again] = [places(), places()];
    expect(once.flat().every(Number.isFinite)).toBe(true);
    expect(again).toEqual(once);
  });

  it('piece_onAPhone_isTheSketchAlone', () => {
    const { kit, far } = placed(draw, false);
    expect(kit.stalls).toEqual([]);
    expect(triangles(far)).toBeLessThan(900);
    expect(far.length).toBeGreaterThan(0);
  });
});

it('phoneBox_atNight_glowsFromAfarAndIsLitInsideNearby', () => {
  const { far, near } = placed((kit) => phoneBox(kit, 0, 0, 1.5));
  expect(layers(far)).toContain('glow');
  expect(layers(near)).toEqual(expect.arrayContaining(['glow', 'ware', 'glass']));
});

it('pillarBox_withARobin_hasItInWinterOnly', () => {
  const height = (season: 'winter' | 'summer') =>
    growIn({ season, world: 'classic' }, () => reach(placed((kit) => pillarBox(kit, 0, 0), true, 3).near).max.y);
  expect(height('winter')).toBeGreaterThan(height('summer') + 0.05);
});
