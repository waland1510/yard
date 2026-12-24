// @vitest-environment jsdom
import * as THREE from 'three';
import { landmarkScene, PICCADILLY_CIRCUS } from '../core/map-data';
import { installFakeCanvas } from '../test/fake-canvas';
import { installMatchMedia } from '../test/match-media';
import { buildPiccadillyCircus } from './piccadilly-circus';

vi.mock('./canvas-textures', async () => ({
  ...(await vi.importActual<typeof import('./canvas-textures')>('./canvas-textures')),
  makePavingTexture: () => null,
}));

beforeEach(installFakeCanvas);
afterEach(() => vi.restoreAllMocks());

it('landmarkScene_piccadillyCircus_onlyAppearsInClassic', () => {
  expect(landmarkScene(PICCADILLY_CIRCUS, 'classic')).toBe('piccadilly-circus');
  expect(landmarkScene(PICCADILLY_CIRCUS, 'barbie')).toBeNull();
  expect(landmarkScene(PICCADILLY_CIRCUS, 'harry-potter')).toBeNull();
});

it.each([true, false])('piccadillyCircus_reducedMotion_%s_controlsScreensWaterAndPedestrians', (reduced) => {
  installMatchMedia(reduced);
  const scene = buildPiccadillyCircus();
  const panels = scene.group.getObjectsByProperty('name', 'piccadilly-screen') as THREE.Mesh<
    THREE.PlaneGeometry,
    THREE.ShaderMaterial
  >[];
  const road = scene.group.getObjectByName('screen-reflections') as THREE.Mesh<
    THREE.PlaneGeometry,
    THREE.ShaderMaterial
  >;
  const crowd = scene.group.getObjectByName('night-crowd') as THREE.InstancedMesh;
  const spray = scene.group.getObjectByName('fountain-spray') as THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  const before = crowd.instanceMatrix.version;
  expect(panels).toHaveLength(3);
  expect(scene.group.getObjectByName('winged-archer')).toBeDefined();
  scene.tick(1.47);
  expect(crowd.instanceMatrix.version === before).toBe(reduced);
  expect(spray.material.uniforms.time.value).toBe(reduced ? 0 : 1.47);
  for (const panel of panels) {
    expect(panel.material.uniforms.time).toBe(road.material.uniforms.time);
    expect(panel.material.uniforms.time.value).toBe(reduced ? 0 : 1.47);
  }
  const release = vi.spyOn(crowd, 'dispose');
  const textures = vi.spyOn(THREE.CanvasTexture.prototype, 'dispose');
  scene.dispose();
  expect(release).toHaveBeenCalledTimes(1);
  expect(textures).toHaveBeenCalledTimes(2);
});
