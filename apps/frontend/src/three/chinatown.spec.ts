// @vitest-environment jsdom
import * as THREE from 'three';
import { CHINATOWN, landmarkScene } from '../core/map-data';
import { installMatchMedia } from '../test/match-media';
import { buildChinatown } from './chinatown';

beforeEach(() => {
  const draw = () => undefined;
  const gradient = () => ({ addColorStop: draw });
  const ctx: unknown = new Proxy(
    {},
    {
      get: (_, key) => (key === 'createRadialGradient' || key === 'createLinearGradient' ? gradient : draw),
      set: () => true,
    }
  );
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx as CanvasRenderingContext2D);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it('landmarkScene_chinatown_onlyAppearsInClassic', () => {
  expect(landmarkScene(CHINATOWN, 'classic')).toBe('chinatown');
  expect(landmarkScene(CHINATOWN, 'barbie')).toBeNull();
  expect(landmarkScene(CHINATOWN, 'harry-potter')).toBeNull();
});

it.each([true, false])('chinatown_danceCrowdAndConfetti_respectReducedMotion=%s', (reduced) => {
  installMatchMedia(reduced);
  const scene = buildChinatown();
  const head = scene.group.getObjectByName('festival-lion') as THREE.Group;
  const jaw = scene.group.getObjectByName('lion-jaw') as THREE.Group;
  const crowd = scene.group.getObjectByName('night-crowd') as THREE.InstancedMesh;
  const paper = scene.group.getObjectByName('festival-paper') as THREE.InstancedMesh;
  const initial = head.position.clone();
  const start = jaw.rotation.x;
  const walkers = crowd.instanceMatrix.array.slice();
  const pieces = paper.instanceMatrix.array.slice();
  const release = vi.spyOn(paper, 'dispose');
  const free = vi.spyOn(paper.geometry, 'dispose');
  scene.tick(42, 2);
  expect(head.position.y < initial.y - 0.5).toBe(!reduced);
  expect(crowd.instanceMatrix.array.every((v, i) => v === walkers[i])).toBe(reduced);
  expect(paper.instanceMatrix.array.every((v, i) => v === pieces[i])).toBe(reduced);
  scene.tick(43, 2.25);
  expect(jaw.rotation.x < start).toBe(!reduced);
  scene.tick(58, 16);
  expect(head.position.distanceTo(initial)).toBeCloseTo(0);
  expect(jaw.rotation.x).toBeCloseTo(start);
  scene.dispose();
  expect(release).toHaveBeenCalledTimes(1);
  expect(free).toHaveBeenCalledTimes(1);
});

it('chinatown_jump_bothPerformersLandOnEachGong', () => {
  installMatchMedia(false);
  const scene = buildChinatown();
  const feet = scene.group.getObjectByName('lion-shoes') as THREE.InstancedMesh;
  const matrix = new THREE.Matrix4();
  function heights(t: number) {
    scene.tick(t);
    return Array.from({ length: feet.count }, (_, i) => {
      feet.getMatrixAt(i, matrix);
      return matrix.elements[13];
    });
  }
  const floor = heights(0);
  expect(floor).toHaveLength(4);
  for (const beat of [4, 12]) {
    const air = heights(beat - 0.28);
    const landed = heights(beat);
    for (let i = 0; i < 4; i++) {
      expect(air[i]).toBeGreaterThan(floor[i] + 0.36);
      expect(landed[i]).toBeCloseTo(floor[i]);
    }
  }
  scene.dispose();
});
