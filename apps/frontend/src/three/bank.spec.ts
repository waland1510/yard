// @vitest-environment jsdom
import * as THREE from 'three';
import { BANK, landmarkScene } from '../core/map-data';
import { installMatchMedia } from '../test/match-media';
import { buildBank } from './bank';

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
  } as unknown as CanvasRenderingContext2D);
});
afterEach(() => vi.restoreAllMocks());

it('landmarkScene_bank_onlyAppearsInClassic', () => {
  expect(landmarkScene(BANK, 'classic')).toBe('bank');
  expect(landmarkScene(BANK, 'barbie')).toBeNull();
  expect(landmarkScene(BANK, 'harry-potter')).toBeNull();
});

it.each([true, false])('bank_reducedMotion_%s_controlsClockCrowdAndReflections', (reduced) => {
  installMatchMedia(reduced);
  const scene = buildBank();
  const { group } = scene;
  const hand = group.getObjectByName('bank-second-hand') as THREE.Mesh;
  const reflections = group.getObjectByName('bank-reflections') as THREE.Mesh<
    THREE.PlaneGeometry,
    THREE.ShaderMaterial
  >;
  const umbrellas = group.getObjectByName('commuter-umbrellas') as THREE.InstancedMesh;
  const start = umbrellas.instanceMatrix.array.slice();
  scene.tick(-0.008);
  scene.tick(15);
  expect(hand.rotation.z).toBeCloseTo(reduced ? 0 : -Math.PI / 2);
  expect(reflections.material.uniforms.time.value).toBe(reduced ? 0 : 15);
  expect(umbrellas.instanceMatrix.array.every(Number.isFinite)).toBe(true);
  expect(umbrellas.instanceMatrix.array.every((v, i) => v === start[i])).toBe(reduced);
  const release = vi.spyOn(hand.geometry, 'dispose');
  const dispose = vi.spyOn(umbrellas, 'dispose');
  const textures = vi.spyOn(THREE.CanvasTexture.prototype, 'dispose');
  scene.dispose();
  expect(release).toHaveBeenCalledOnce();
  expect(dispose).toHaveBeenCalledOnce();
  expect(textures).toHaveBeenCalledTimes(5);
});
