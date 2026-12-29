// @vitest-environment jsdom
import * as THREE from 'three';
import { installFakeCanvas } from '../test/fake-canvas';
import { createDreamSlide } from './dream-slide';
import { STATION_FOOTPRINT } from './station-house';

beforeEach(installFakeCanvas);
afterEach(() => {
  vi.restoreAllMocks();
});

const meshesOf = (root: THREE.Object3D, except: THREE.Object3D) => {
  const meshes: THREE.Mesh[] = [];
  root.traverse((part) => part instanceof THREE.Mesh && part !== except && meshes.push(part));
  return meshes;
};

const triangles = (meshes: THREE.Mesh[]) =>
  meshes.reduce((sum, { geometry }) => sum + (geometry.index?.count ?? geometry.attributes.position.count) / 3, 0);

it.each([true, false])('dreamSlide_fine%s_standsWithinTheStationsPlot', (fine) => {
  const { group, hitMesh } = createDreamSlide(74, fine);
  const box = new THREE.Box3();
  for (const mesh of meshesOf(group, hitMesh)) box.expandByObject(mesh);
  expect(box.max.x - box.min.x).toBeLessThan(STATION_FOOTPRINT.width + 0.3);
  expect(box.min.z).toBeGreaterThan(-STATION_FOOTPRINT.depth - 0.4);
  expect(box.max.z).toBeLessThan(0.5);
  expect(box.min.y).toBeGreaterThan(-0.05);
  expect(new THREE.Box3().setFromObject(hitMesh).containsPoint(new THREE.Vector3(0, 8, -2.4))).toBe(true);
});

it('dreamSlide_lowTier_isLighterThanTheHighOne', () => {
  const count = (fine: boolean) => {
    const { group, hitMesh } = createDreamSlide(74, fine);
    return triangles(meshesOf(group, hitMesh));
  };
  expect(count(false)).toBeLessThan(count(true) / 3);
});

it('dreamSlide_hovered_lightsUpAndGoesBack', () => {
  const { group, hitMesh, setHover } = createDreamSlide(74);
  const levels = () =>
    meshesOf(group, hitMesh)
      .filter(({ name }) => name !== 'vehicle-focus')
      .flatMap(({ material }) => (material instanceof THREE.MeshStandardMaterial ? [material.emissiveIntensity] : []));
  const before = levels();
  setHover(true);
  expect(levels()).not.toEqual(before);
  setHover(false);
  levels().forEach((level, i) => expect(level).toBeCloseTo(before[i]));
});
