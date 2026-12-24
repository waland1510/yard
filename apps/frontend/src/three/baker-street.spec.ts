// @vitest-environment jsdom
import type * as THREE from 'three';
import { landmarkScene } from '../core/map-data';
import { installFakeCanvas } from '../test/fake-canvas';
import { installMatchMedia } from '../test/match-media';
import { buildBakerStreet } from './baker-street';

vi.mock('./canvas-textures', async () => ({
  ...(await vi.importActual<typeof import('./canvas-textures')>('./canvas-textures')),
  makePavingTexture: () => null,
}));

beforeEach(installFakeCanvas);
afterEach(() => vi.restoreAllMocks());

it('landmarkScene_bakerStreet_onlyAppearsInClassic', () => {
  expect(landmarkScene(13, 'classic')).toBe('baker-street');
  expect(landmarkScene(13, 'barbie')).toBeNull();
  expect(landmarkScene(13, 'harry-potter')).toBeNull();
});

it.each([true, false])('bakerStreet_reducedMotion_%s_controlsMistAndStudy', (reduced) => {
  installMatchMedia(reduced);
  const scene = buildBakerStreet();
  const shadow = scene.group.getObjectByName('study-shadow');
  const fog = scene.group.getObjectByName('street-mist') as THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  expect(shadow).toBeDefined();
  const x = shadow?.position.x;
  scene.tick(2);
  expect(shadow?.position.x === x).toBe(reduced);
  expect(fog.material.uniforms.time.value).toBe(reduced ? 0 : 2);
  const release = vi.spyOn(fog.geometry, 'dispose');
  scene.dispose();
  expect(release).toHaveBeenCalledTimes(1);
});
