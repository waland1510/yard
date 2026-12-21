// @vitest-environment jsdom
import * as THREE from 'three';
import { landmarkScene, ST_PAULS } from '../core/map-data';
import { installMatchMedia } from '../test/match-media';
import { buildStPauls } from './st-pauls';

vi.mock('./canvas-textures', async () => ({
  ...(await vi.importActual<typeof import('./canvas-textures')>('./canvas-textures')),
  makePavingTexture: () => null,
}));

beforeEach(() => {
  const draw = () => undefined;
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    fillRect: draw,
    fillText: draw,
    translate: draw,
    rotate: draw,
    beginPath: draw,
    moveTo: draw,
    lineTo: draw,
    stroke: draw,
    arc: draw,
  } as unknown as CanvasRenderingContext2D);
});
afterEach(() => vi.restoreAllMocks());

it('landmarkScene_stPauls_onlyAppearsInClassic', () => {
  expect(landmarkScene(ST_PAULS, 'classic')).toBe('st-pauls');
  expect(landmarkScene(ST_PAULS, 'barbie')).toBeNull();
  expect(landmarkScene(ST_PAULS, 'harry-potter')).toBeNull();
});

it.each([true, false])('stPauls_reducedMotion_%s_controlsFlightAndClouds', (reduced) => {
  installMatchMedia(reduced);
  const scene = buildStPauls();
  const { group } = scene;
  const dome = group.getObjectByName('great-dome') as THREE.Mesh;
  const sky = group.getObjectByName('cathedral-sunset') as THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  const flock = group.getObjectByName('cathedral-pigeons') as THREE.InstancedMesh;
  const wings = group.getObjectByName('pigeon-wings') as THREE.InstancedMesh;
  const start = flock.instanceMatrix.array.slice();
  const beat = wings.instanceMatrix.array.slice();
  scene.tick(-0.008);
  scene.tick(1.85);
  expect(sky.material.uniforms.time.value).toBe(reduced ? 0 : 1.85);
  expect(flock.instanceMatrix.array.every(Number.isFinite)).toBe(true);
  expect(flock.instanceMatrix.array.every((v, i) => v === start[i])).toBe(reduced);
  expect(wings.instanceMatrix.array.every((v, i) => v === beat[i])).toBe(reduced);
  const release = vi.spyOn(dome.geometry, 'dispose');
  const dispose = vi.spyOn(wings, 'dispose');
  const textures = vi.spyOn(THREE.CanvasTexture.prototype, 'dispose');
  scene.dispose();
  expect(release).toHaveBeenCalledOnce();
  expect(dispose).toHaveBeenCalledOnce();
  expect(textures).toHaveBeenCalledTimes(3);
});
