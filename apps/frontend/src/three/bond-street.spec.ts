// @vitest-environment jsdom
import type * as THREE from 'three';
import { BOND_STREET, landmarkScene } from '../core/map-data';
import { installMatchMedia } from '../test/match-media';
import { buildBondStreet } from './bond-street';

beforeEach(() => {
  const draw = () => undefined;
  const gradient = () => ({ addColorStop: draw });
  const context: unknown = new Proxy(
    {},
    {
      get: (_, name) => {
        if (name === 'measureText') return () => ({ width: 220 });
        if (name === 'createLinearGradient' || name === 'createRadialGradient') return gradient;
        return draw;
      },
      set: () => true,
    }
  );
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context as CanvasRenderingContext2D);
});
afterEach(() => vi.restoreAllMocks());

it('landmarkScene_bondStreet_onlyAppearsInClassic', () => {
  expect(landmarkScene(BOND_STREET, 'classic')).toBe('bond-street');
  expect(landmarkScene(BOND_STREET, 'barbie')).toBeNull();
  expect(landmarkScene(BOND_STREET, 'harry-potter')).toBeNull();
});

it.each([true, false])('bondStreet_reducedMotion_%s_controlsShoppersAndCrystalLights', (reduced) => {
  installMatchMedia(reduced);
  const scene = buildBondStreet();
  const shoppers = scene.group.getObjectByName('night-crowd') as THREE.InstancedMesh;
  const handles = scene.group.getObjectByName('shopping-bag-handles') as THREE.InstancedMesh;
  const lights = scene.group.getObjectByName('crystal-glints') as THREE.InstancedMesh<
    THREE.PlaneGeometry,
    THREE.MeshBasicMaterial
  >;
  const pavement = scene.group.getObjectByName('boutique-reflections') as THREE.Mesh;
  const map = lights.material.map;
  if (!map) throw new Error('Expected a painted crystal glint');
  const dispose = vi.spyOn(map, 'dispose');
  const release = vi.spyOn(pavement.geometry, 'dispose');
  const releaseBatch = vi.spyOn(handles, 'dispose');
  expect(handles.count * 2).toBe(shoppers.count);
  const batches = [shoppers, handles, lights];
  const initial = batches.map((mesh) => mesh.instanceMatrix.array.slice());
  scene.tick(5);
  for (const [i, batch] of batches.entries()) {
    expect(batch.instanceMatrix.array.every(Number.isFinite)).toBe(true);
    expect(batch.instanceMatrix.array.every((v, j) => v === initial[i][j])).toBe(reduced);
  }
  scene.dispose();
  expect(dispose).toHaveBeenCalledTimes(1);
  expect(release).toHaveBeenCalledTimes(1);
  expect(releaseBatch).toHaveBeenCalledTimes(1);
});
