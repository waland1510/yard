// @vitest-environment jsdom
import type * as THREE from 'three';
import { landmarkScene, MARYLEBONE } from '../core/map-data';
import { installMatchMedia } from '../test/match-media';
import { buildMarylebone } from './marylebone';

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

it('landmarkScene_marylebone_onlyAppearsInClassic', () => {
  expect(landmarkScene(MARYLEBONE, 'classic')).toBe('marylebone');
  expect(landmarkScene(MARYLEBONE, 'barbie')).toBeNull();
  expect(landmarkScene(MARYLEBONE, 'harry-potter')).toBeNull();
});

it.each([true, false])('marylebone_reducedMotion_%s_controlsTheCafeTerrace', (reduced) => {
  installMatchMedia(reduced);
  const scene = buildMarylebone();
  const diner = scene.group.getObjectByName('cafe-guest') as THREE.Group;
  const tail = scene.group.getObjectByName('tabby-tail') as THREE.Mesh;
  const steam = scene.group.getObjectByName('cafe-steam') as THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  const releaseGeometry = vi.spyOn(steam.geometry, 'dispose');
  const releaseSteam = vi.spyOn(steam.material, 'dispose');
  const releaseTail = vi.spyOn(tail.geometry, 'dispose');
  const initial = diner.rotation.clone();
  scene.tick(3);
  expect(diner.rotation.equals(initial)).toBe(reduced);
  expect(steam.material.uniforms.time.value).toBe(reduced ? 0 : 3);
  const angle = tail.rotation.z;
  scene.tick(6);
  expect(angle === tail.rotation.z).toBe(reduced);
  scene.dispose();
  expect(releaseGeometry).toHaveBeenCalledTimes(1);
  expect(releaseSteam).toHaveBeenCalledTimes(1);
  expect(releaseTail).toHaveBeenCalledTimes(1);
});
