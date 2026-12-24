// @vitest-environment jsdom
import * as THREE from 'three';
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
  const shoppers = scene.group.getObjectByName('crowd-faces') as THREE.InstancedMesh;
  const bags = scene.group.getObjectByName('shopping-bags') as THREE.InstancedMesh;
  const lights = scene.group.getObjectByName('crystal-glints') as THREE.InstancedMesh<
    THREE.PlaneGeometry,
    THREE.MeshBasicMaterial
  >;
  const pavement = scene.group.getObjectByName('boutique-reflections') as THREE.Mesh;
  const map = lights.material.map;
  if (!map) throw new Error('Expected a painted crystal glint');
  const dispose = vi.spyOn(map, 'dispose');
  const release = vi.spyOn(pavement.geometry, 'dispose');
  const releaseBatch = vi.spyOn(bags, 'dispose');
  expect(bags.count * 2).toBe(shoppers.count);
  const batches = [shoppers, bags, lights];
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

it('bondStreet_tallEndHouses_letNoSkyThroughTheirAttics', () => {
  installMatchMedia(true);
  const { group, dispose } = buildBondStreet('high');
  group.updateMatrixWorld(true);
  const eye = new THREE.Raycaster(new THREE.Vector3(0, 1.7, 0));
  const gaps: string[] = [];
  for (const side of [-1, 1]) {
    for (const deep of [1.6, 2.6, 3.6, 4.6]) {
      for (const up of [0.4, 1, 1.6]) {
        const attic = group.localToWorld(new THREE.Vector3(side * (14.2 - deep * 0.7), 14.9 + up, -26 - deep * 0.7));
        eye.far = attic.distanceTo(eye.ray.origin) + 0.1;
        eye.ray.lookAt(attic);
        if (eye.intersectObject(group).length === 0) gaps.push(`side ${side}, ${deep} deep, ${up} up`);
      }
    }
  }
  expect(gaps).toEqual([]);
  dispose();
});
