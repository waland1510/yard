// @vitest-environment jsdom
import * as THREE from 'three';
import { landmarkScene } from '../core/map-data';
import { installMatchMedia } from '../test/match-media';
import { buildOxfordCircus } from './oxford-circus';

vi.mock('./canvas-textures', async () => ({
  ...(await vi.importActual<typeof import('./canvas-textures')>('./canvas-textures')),
  makePavingTexture: () => null,
}));

beforeEach(() => {
  const draw = () => undefined;
  const gradient = () => ({ addColorStop: draw });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    fillRect: draw,
    fillText: draw,
    createLinearGradient: gradient,
    createRadialGradient: gradient,
    beginPath: draw,
    closePath: draw,
    moveTo: draw,
    lineTo: draw,
    arc: draw,
    stroke: draw,
    fill: draw,
    save: draw,
    restore: draw,
    translate: draw,
    scale: draw,
    bezierCurveTo: draw,
  } as unknown as CanvasRenderingContext2D);
});
afterEach(() => vi.restoreAllMocks());

it('landmarkScene_oxfordCircus_onlyAppearsInClassic', () => {
  expect(landmarkScene(67, 'classic')).toBe('oxford-circus');
  expect(landmarkScene(67, 'barbie')).toBeNull();
  expect(landmarkScene(67, 'harry-potter')).toBeNull();
});

it.each([true, false])('oxfordCircus_reducedMotion_%s_controlsCrowdTrafficAndNeon', (reduced) => {
  installMatchMedia(reduced);
  const scene = buildOxfordCircus();
  const crowd = scene.group.getObjectByName('night-crowd') as THREE.InstancedMesh;
  const traffic = scene.group.getObjectByName('cross-traffic') as THREE.InstancedMesh;
  const street = scene.group.getObjectByName('neon-reflection') as THREE.Mesh<
    THREE.PlaneGeometry,
    THREE.ShaderMaterial
  >;
  const first = crowd.instanceMatrix.version;
  const cars = traffic.instanceMatrix.version;
  scene.tick(2);
  expect(crowd.instanceMatrix.version === first).toBe(reduced);
  expect(traffic.instanceMatrix.version === cars).toBe(reduced);
  expect(street.material.uniforms['time'].value).toBe(reduced ? 0 : 2);
  const release = vi.spyOn(crowd, 'dispose');
  const textures = vi.spyOn(THREE.CanvasTexture.prototype, 'dispose');
  scene.dispose();
  expect(release).toHaveBeenCalledTimes(1);
  expect(textures).toHaveBeenCalledTimes(2);
});
