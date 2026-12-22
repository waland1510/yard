// @vitest-environment jsdom
import type * as THREE from 'three';
import { CAMDEN_MARKET, landmarkScene } from '../core/map-data';
import { installMatchMedia } from '../test/match-media';
import { buildCamdenMarket } from './camden-market';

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

it('landmarkScene_camdenMarket_onlyAppearsInClassic', () => {
  expect(landmarkScene(CAMDEN_MARKET, 'classic')).toBe('camden-market');
  expect(landmarkScene(CAMDEN_MARKET, 'barbie')).toBeNull();
  expect(landmarkScene(CAMDEN_MARKET, 'harry-potter')).toBeNull();
});

it.each([true, false])('camdenMarket_bandCrowdAndSteam_respectReducedMotion=%s', (reduced) => {
  installMatchMedia(reduced);
  const scene = buildCamdenMarket();
  const strum = scene.group.getObjectByName('camden-strum') as THREE.Group;
  const sticks = scene.group.getObjectsByProperty('name', 'camden-stick');
  const plumes = scene.group.getObjectsByProperty('name', 'cafe-steam');
  const steam = plumes[0] as THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  const walkers = scene.group.getObjectByName('night-crowd') as THREE.InstancedMesh;
  expect(plumes).toHaveLength(8);
  expect(sticks).toHaveLength(2);
  const sticksAtStart = sticks.map((stick) => stick.rotation.z);
  const crowdAtStart = walkers.instanceMatrix.array.slice();
  const geometry = vi.spyOn(steam.geometry, 'dispose');
  const vapour = vi.spyOn(steam.material, 'dispose');
  const crowd = vi.spyOn(walkers, 'dispose');

  scene.tick(5, 0.125);
  expect(strum.rotation.z).toBeCloseTo(reduced ? -0.41 : 0.12);
  expect(sticks.every((stick, i) => stick.rotation.z === sticksAtStart[i])).toBe(reduced);
  expect(steam.material.uniforms.time.value).toBe(reduced ? 0 : 5);
  expect(walkers.instanceMatrix.array.every((value, i) => value === crowdAtStart[i])).toBe(reduced);
  scene.dispose();
  for (const dispose of [geometry, vapour, crowd]) expect(dispose).toHaveBeenCalledTimes(1);
});
