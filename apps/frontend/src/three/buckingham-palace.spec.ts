// @vitest-environment jsdom
import * as THREE from 'three';
import { BUCKINGHAM_PALACE, landmarkScene } from '../core/map-data';
import { installMatchMedia } from '../test/match-media';
import { buildBuckinghamPalace } from './buckingham-palace';
import { LANDMARKS } from './landmarks';
import { isRestless } from './mesh-flags';
import { companyOf } from './throng';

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
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it('landmarkScene_buckinghamPalace_isFoundAtItsStop', () => {
  expect(landmarkScene(BUCKINGHAM_PALACE)).toBe('buckingham-palace');
});

it.each([true, false])('buckinghamPalace_ceremony_respectsReducedMotion=%s', (reduced) => {
  installMatchMedia(reduced);
  const scene = buildBuckinghamPalace();
  const gates = scene.group.getObjectsByProperty('name', 'palace-gate');
  const marchers = scene.group.getObjectsByProperty('name', 'marching-guard');
  const banner = scene.group.getObjectByName('palace-flag') as THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  const flag = banner.geometry.getAttribute('position');
  const gloves = scene.group.getObjectByName('guard-gloves') as THREE.InstancedMesh;
  const pose = new THREE.Matrix4();
  const lower = vi.spyOn(banner.material.map as THREE.Texture, 'dispose');
  const release = vi.spyOn(gloves, 'dispose');
  const start = flag.array.slice();
  expect(gates).toHaveLength(2);
  expect(gates.every(isRestless)).toBe(true);
  expect(marchers).toHaveLength(10);
  expect(scene.group.getObjectsByProperty('name', 'palace-sentry')).toHaveLength(2);
  expect(gates[0].rotation.y).toBe(0);
  const first = marchers[0].position.x;
  scene.tick(62, 2.75);
  gloves.getMatrixAt(0, pose);
  expect(pose.elements[13] > 1.7).toBe(!reduced);
  expect(gates[0].rotation.y).toBe(0);
  scene.tick(71, 12);
  expect(gates[0].rotation.y > 1).toBe(!reduced);
  expect(gates[0].rotation.y).toBeCloseTo(-gates[1].rotation.y);
  expect(marchers[0].position.x > first).toBe(!reduced);
  expect(flag.array.every((value, i) => value === start[i])).toBe(reduced);
  scene.tick(79, 20);
  gloves.getMatrixAt(0, pose);
  expect(pose.elements[13]).toBeLessThan(1);
  expect(gates[0].rotation.y).toBe(0);
  scene.dispose();
  expect(lower).toHaveBeenCalledTimes(1);
  expect(release).toHaveBeenCalledTimes(1);
});

it('buckinghamPalace_planeTrees_keepClearOfTheHousesBesideIt', () => {
  installMatchMedia(true);
  const scene = buildBuckinghamPalace();
  const { terracesFrom } = LANDMARKS['buckingham-palace'];
  const place = new THREE.Matrix4();
  const spots: number[] = [];
  for (const wood of scene.group.getObjectsByProperty('name', 'grove-wood') as THREE.InstancedMesh[]) {
    for (let i = 0; i < wood.count; i++) {
      wood.getMatrixAt(i, place);
      spots.push(Math.abs(place.elements[12]));
    }
  }
  expect(spots).toHaveLength(14);
  expect(Math.max(...spots)).toBeLessThan((terracesFrom ?? 0) - 2);
  scene.dispose();
});

it('buckinghamPalace_march_keepsTheSupportingFootPlantedBetweenBeats', () => {
  installMatchMedia(false);
  const scene = buildBuckinghamPalace();
  const boots = scene.group.getObjectByName('guard-boots') as THREE.InstancedMesh;
  const matrix = new THREE.Matrix4();
  const bootAt = (index: number, time: number) => {
    scene.tick(time);
    boots.getMatrixAt(index, matrix);
    return new THREE.Vector3().setFromMatrixPosition(matrix);
  };
  const planted = bootAt(4, 12);
  const raised = bootAt(5, 12.25);
  expect(bootAt(4, 12.25).distanceTo(planted)).toBeCloseTo(0);
  expect(raised.y).toBeGreaterThan(planted.y);
  expect(bootAt(5, 12.5).y).toBeCloseTo(planted.y);
  scene.dispose();
});

it('palaceGates_whileTheyStandOpen_letOneInAndAreInTheWayOtherwise', () => {
  installMatchMedia(false);
  const scene = buildBuckinghamPalace();
  const company = companyOf(scene.group);
  const pushed = (across: number, deep: number) => {
    const { x, z } = scene.group.localToWorld(new THREE.Vector3(across, 0, deep));
    const way = company.clear(x, z, 0);
    return Math.hypot(way.x, way.z);
  };
  scene.tick(0, 0.5);
  for (const across of [-4, -2.6, -1.1, 0.8, 2.2, 4.4]) expect(pushed(across, -14.5)).toBeGreaterThan(0.2);
  scene.tick(0, 11);
  for (const across of [-2.6, -1.1, 0.8, 2.2]) expect(pushed(across, -14.5)).toBe(0);
  expect(pushed(-3.9, -17.3)).toBeGreaterThan(0.2);
  scene.dispose();
});
