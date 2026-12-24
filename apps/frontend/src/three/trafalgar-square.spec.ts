// @vitest-environment jsdom
import type * as THREE from 'three';
import { landmarkScene, TRAFALGAR_SQUARE } from '../core/map-data';
import { installMatchMedia } from '../test/match-media';
import { buildTrafalgarSquare } from './trafalgar-square';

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

it('landmarkScene_trafalgarSquare_onlyAppearsInClassic', () => {
  expect(landmarkScene(TRAFALGAR_SQUARE, 'classic')).toBe('trafalgar-square');
  expect(landmarkScene(TRAFALGAR_SQUARE, 'barbie')).toBeNull();
  expect(landmarkScene(TRAFALGAR_SQUARE, 'harry-potter')).toBeNull();
});

it.each([
  ['high', true],
  ['high', false],
  ['low', true],
  ['low', false],
] as const)('trafalgarSquare_sprayAndFlock_%s_respectReducedMotion=%s', (quality, reduced) => {
  installMatchMedia(reduced);
  const scene = buildTrafalgarSquare(quality);
  const jets = scene.group.getObjectsByProperty('name', 'fountain-spray') as THREE.Mesh<
    THREE.BufferGeometry,
    THREE.ShaderMaterial
  >[];
  const wings = scene.group.getObjectByName('pigeon-wings') as THREE.InstancedMesh;
  const walk = scene.group.getObjectByName('night-crowd') as THREE.InstancedMesh;
  expect(jets).toHaveLength(2);
  const pose = () =>
    jets.map(({ geometry, material }) =>
      quality === 'high' ? [material.uniforms.time.value] : Array.from(geometry.getAttribute('position').array)
    );
  const start = pose();
  const before = [wings.instanceMatrix.version, walk.instanceMatrix.version];
  const free = vi.spyOn(wings, 'dispose');
  scene.tick(2.75);
  const [left, right] = pose();
  expect([...left, ...right].every(Number.isFinite)).toBe(true);
  expect([left, right].map((jet, i) => jet.every((value, j) => value === start[i][j]))).toEqual([reduced, reduced]);
  if (!reduced) expect(left).not.toEqual(right);
  expect(wings.instanceMatrix.version > before[0]).toBe(!reduced);
  expect(walk.instanceMatrix.version > before[1]).toBe(!reduced);
  scene.dispose();
  expect(free).toHaveBeenCalledTimes(1);
});

it.each([true, false])('trafalgarSquare_wetSheenOnLow_respectsReducedMotion=%s', (reduced) => {
  installMatchMedia(reduced);
  const scene = buildTrafalgarSquare('low');
  const { material } = scene.group.getObjectByName('twilight-reflections') as THREE.Mesh<
    THREE.PlaneGeometry,
    THREE.ShaderMaterial
  >;
  const release = vi.spyOn(material, 'dispose');
  scene.tick(2.75);
  expect(material.uniforms.time.value).toBe(reduced ? 0 : 2.75);
  scene.dispose();
  expect(release).toHaveBeenCalledTimes(1);
});

it('trafalgarSquare_resize_reframesBothPoolsUntilDisposal', () => {
  installMatchMedia(true);
  vi.stubGlobal('innerWidth', 1280);
  vi.stubGlobal('innerHeight', 720);
  const scene = buildTrafalgarSquare();
  const pools = scene.group.getObjectsByProperty('name', 'trafalgar-fountain');
  expect(pools).toHaveLength(2);
  const distance = Math.abs(pools[0].position.x);
  vi.stubGlobal('innerWidth', 360);
  window.dispatchEvent(new Event('resize'));
  const narrow = Math.abs(pools[0].position.x);
  expect(narrow).toBeLessThan(distance);
  expect(pools[1].position.x).toBeCloseTo(narrow);
  scene.dispose();
  vi.stubGlobal('innerWidth', 1280);
  window.dispatchEvent(new Event('resize'));
  expect(pools[1].position.x).toBeCloseTo(narrow);
});
