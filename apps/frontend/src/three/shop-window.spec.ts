import * as THREE from 'three';
import { makeRng } from './rng';
import { clothesRail, handbag, mannequin, raiseDisplays, showcase } from './shop-window';
import { type Layer, StreetKit } from './street-kit';

const WINDOW = { width: 3, height: 2.5, depth: 1.6, sill: 0.4, back: 0x887766, floor: 0x665544 } as const;
const pointsOf = (kit: StreetKit, layer: Layer) => {
  const batch = kit.layers.get(layer);
  return batch ? Array.from(batch.geometry().attributes.position.array) : [];
};
const spanOf = (points: readonly number[], axis: 0 | 1 | 2) => {
  const along = points.filter((_, i) => i % 3 === axis);
  return [Math.min(...along), Math.max(...along)];
};

it('showcase_anyWindow_liesBehindItsGlass', () => {
  const kit = new StreetKit(true);
  showcase(kit, WINDOW);
  const [back, front] = spanOf(pointsOf(kit, 'solid'), 2);
  expect(back).toBeCloseTo(-WINDOW.depth);
  expect(front).toBeLessThanOrEqual(0);
  expect(spanOf(pointsOf(kit, 'pane'), 2)[0]).toBeGreaterThan(front);
  expect(spanOf(pointsOf(kit, 'solid'), 1)).toEqual([expect.closeTo(WINDOW.sill), expect.closeTo(2.9)]);
});

it.each(['gown', 'skirt', 'coat'] as const)('mannequin_in_%s_isAsTallAsAPerson', (garment) => {
  const kit = new StreetKit(true);
  mannequin(kit, [0, 0.5, 0], { garment, cloth: 0x223355, trim: 0xccbb99 }, 0.3);
  const [foot, head] = spanOf(pointsOf(kit, 'solid'), 1);
  expect(foot).toBeGreaterThanOrEqual(0.49);
  expect(foot).toBeLessThan(0.56);
  expect(head - 0.5).toBeCloseTo(1.79, 1);
});

it('clothesRail_sameSeed_hangsTheSameClothes', () => {
  const hung = (seed: number) => {
    const kit = new StreetKit(true);
    clothesRail(kit, [0, 0, 0], 2, [0x224466, 0x884422], makeRng(seed));
    return pointsOf(kit, 'solid');
  };
  expect(hung(5)).toEqual(hung(5));
  expect(hung(5)).not.toEqual(hung(6));
});

it('raiseDisplays_fullWindow_drawsOneMeshPerLayer', () => {
  const kit = new StreetKit(true);
  const group = new THREE.Group();
  showcase(kit, WINDOW);
  handbag(kit, [0, 0.4, -0.6], 0.3, 0x772233);
  mannequin(kit, [1, 0.4, -0.8], { garment: 'coat', cloth: 0x223355, trim: 0xccbb99 }, 0);
  const raised = raiseDisplays(kit, new THREE.Color(1, 1, 1), group);
  expect(raised).toHaveLength(3);
  expect(group.children).toEqual(raised);
});
