// @vitest-environment jsdom
import * as THREE from 'three';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { installFakeCanvas } from '../test/fake-canvas';
import { installMatchMedia } from '../test/match-media';
import { createVehicle } from './vehicle-factory';
import type { VehicleKind } from './vehicle-kit';
import { loadWorld } from './worlds';

type Pane = THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;

beforeEach(() => {
  installFakeCanvas();
  installMatchMedia(false);
});
afterEach(() => vi.restoreAllMocks());

const glassOf = (kind: VehicleKind, node: number, quality: 'high' | 'low'): Pane => {
  const glass = createVehicle(kind, node, 'classic', 'standard', quality).group.getObjectByName('glass');
  if (!(glass instanceof THREE.Mesh)) throw new Error(`The ${kind} has no windows`);
  return glass;
};

it('cabinGlass_onLowTier_sharesOnePictureBetweenBusesAndNotWithTheTaxi', () => {
  const [bus, other, cab] = [glassOf('bus', 1, 'low'), glassOf('bus', 2, 'low'), glassOf('taxi', 1, 'low')];
  expect(bus.material.emissiveMap).toBeInstanceOf(THREE.Texture);
  expect(other.material.emissiveMap).toBe(bus.material.emissiveMap);
  expect(cab.material.emissiveMap).not.toBe(bus.material.emissiveMap);
});

it('cabinGlass_ofACabForHire_showsNobodyInside', () => {
  const blank = document.createElement('canvas').getContext('2d') ?? {};
  const heads = vi.fn();
  const ink: unknown = new Proxy(blank, {
    get: (tools, key) => (key === 'ellipse' ? heads : Reflect.get(tools, key)),
  });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ink as CanvasRenderingContext2D);
  glassOf('taxi', 1, 'high');
  expect(heads).not.toHaveBeenCalled();
  glassOf('bus', 1, 'high');
  expect(heads).toHaveBeenCalled();
});

it.each([
  ['left', 1],
  ['right', -1],
] as const)('glazier_onThe_%s_flankOfABus_showsTheWholeLengthOfBothDecks', (_, side) => {
  const { normal, uv } = glassOf('bus', 1, 'low').geometry.attributes;
  const seen = [new Set<number>(), new Set<number>()];
  for (let i = 0; i < uv.count; i++) {
    if (normal.getX(i) * side < 0.9) continue;
    const deck = 3 - Math.floor(uv.getY(i) * 4);
    seen[deck].add(Math.min(5, Math.floor(uv.getX(i) * 6)));
  }
  for (const sixths of seen) expect([...sixths].sort()).toEqual([0, 1, 2, 3, 4, 5]);
});

it('glazier_onTheFrontOfABusWithThreeDecks_showsTheDriverOnlyBelow', async () => {
  await loadWorld('harry-potter');
  const glass = createVehicle('bus', 1, 'harry-potter', 'standard', 'low').group.getObjectByName('glass') as Pane;
  const { normal, position, uv } = glass.geometry.attributes;
  const seen = [new Set<number>(), new Set<number>(), new Set<number>()];
  for (let i = 0; i < uv.count; i++) {
    if (normal.getZ(i) < 0.9) continue;
    const deck = position.getY(i) < 2.3 ? 0 : position.getY(i) < 3.95 ? 1 : 2;
    seen[deck].add(Math.floor(uv.getX(i) * 4));
  }
  expect(seen.map((views) => [...views])).toEqual([[0], [1], [1]]);
});
